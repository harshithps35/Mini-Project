const prisma = require('../config/database');
const auditService = require('./audit.service');

class ReportService {
  async submitReport({ propertyId, reporterId, reportType, description, evidenceUrls }) {
    // Check if buyer already has an open report on this property
    const openReport = await prisma.buyerReport.findFirst({
      where: {
        propertyId,
        reporterId,
        status: { in: ['SUBMITTED', 'UNDER_INVESTIGATION', 'REVERIFICATION_TRIGGERED'] },
      },
    });

    if (openReport) {
      throw new Error('You already have an active report under review for this property.');
    }

    const report = await prisma.buyerReport.create({
      data: {
        propertyId,
        reporterId,
        reportType,
        description,
        evidenceUrls: evidenceUrls || [],
        status: 'SUBMITTED',
      },
    });

    // Mark property with hasOpenReport flag (transparent banner only, NO auto-suspend)
    await prisma.property.update({
      where: { id: propertyId },
      data: { hasOpenReport: true },
    });

    await auditService.log({
      userId: reporterId,
      action: 'BUYER_REPORT_SUBMITTED',
      entityType: 'BuyerReport',
      entityId: report.id,
      newState: { propertyId, reportType },
    });

    return report;
  }

  async triageReport({ reportId, supervisorId, action, notes }) {
    const report = await prisma.buyerReport.findUnique({
      where: { id: reportId },
      include: { property: true },
    });
    if (!report) throw new Error('Report not found');

    let newStatus = 'UNDER_INVESTIGATION';
    if (action === 'DISMISS') {
      newStatus = 'RESOLVED_NO_ACTION';
    }

    const updated = await prisma.buyerReport.update({
      where: { id: reportId },
      data: {
        status: newStatus,
        assignedToId: supervisorId,
        triagedAt: new Date(),
        resolution: notes,
        substantiated: action !== 'DISMISS',
      },
    });

    if (action === 'DISMISS') {
      // Check if any other open reports remain
      const remaining = await prisma.buyerReport.count({
        where: {
          propertyId: report.propertyId,
          status: { in: ['SUBMITTED', 'UNDER_INVESTIGATION', 'REVERIFICATION_TRIGGERED'] },
        },
      });
      if (remaining === 0) {
        await prisma.property.update({
          where: { id: report.propertyId },
          data: { hasOpenReport: false },
        });
      }
    }

    await auditService.log({
      userId: supervisorId,
      action: `REPORT_TRIAGED_${newStatus}`,
      entityType: 'BuyerReport',
      entityId: reportId,
      newState: { status: newStatus, resolution: notes },
    });

    return updated;
  }

  async submitSellerResponse({ reportId, sellerId, response }) {
    const report = await prisma.buyerReport.findUnique({
      where: { id: reportId },
      include: { property: true },
    });

    if (!report) throw new Error('Report not found');
    if (report.property.sellerId !== sellerId) throw new Error('Unauthorized');

    const updated = await prisma.buyerReport.update({
      where: { id: reportId },
      data: {
        sellerResponse: response,
        sellerRespondedAt: new Date(),
      },
    });

    await auditService.log({
      userId: sellerId,
      action: 'REPORT_SELLER_RESPONDED',
      entityType: 'BuyerReport',
      entityId: reportId,
    });

    return updated;
  }
}

module.exports = new ReportService();
