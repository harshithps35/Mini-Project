const prisma = require('../config/database');
const { validateInspectionLocation } = require('../utils/gis');
const auditService = require('./audit.service');

class InspectionService {
  async scheduleInspection({ propertyId, supervisorId, scheduledDate, assignedById, tx }) {
    const db = tx || prisma;

    const property = await db.property.findUnique({
      where: { id: propertyId },
      include: { seller: true },
    });
    if (!property) throw new Error('Property not found');

    // Hard Gate: COI self-listing check
    if (property.sellerId === supervisorId) {
      throw new Error('Conflict of interest: A supervisor cannot inspect their own listing');
    }

    // Workload check: max 5 active inspections per supervisor
    const activeCount = await db.inspection.count({
      where: {
        supervisorId,
        status: { in: ['SCHEDULED', 'IN_PROGRESS'] },
      },
    });

    if (activeCount >= 5) {
      throw new Error('Supervisor already has 5 active inspections (workload maximum reached)');
    }

    // Create assignment and inspection record
    const assignment = await db.supervisorAssignment.create({
      data: {
        propertyId,
        supervisorId,
        assignedById,
        taskRole: 'FIELD_INSPECTOR',
        districtId: property.districtId,
        status: 'ASSIGNED',
        coiAffirmedAt: new Date(),
      },
    });

    const inspection = await db.inspection.create({
      data: {
        propertyId,
        supervisorId,
        passportVersion: property.currentCycle,
        scheduledDate: new Date(scheduledDate),
        status: 'SCHEDULED',
        assignmentId: assignment.id,
      },
    });

    await db.property.update({
      where: { id: propertyId },
      data: { status: 'INSPECTION_SCHEDULED' },
    });

    await auditService.log({
      userId: assignedById,
      action: 'INSPECTION_SCHEDULED',
      entityType: 'Inspection',
      entityId: inspection.id,
      newState: { inspectionId: inspection.id, supervisorId, scheduledDate },
      tx: db,
    });

    return inspection;
  }

  async recordEvidence({ inspectionId, fileUrl, type = 'PHOTO', caption, gpsLatitude, gpsLongitude, gpsAccuracyM, clientHash, serverHash, tx }) {
    const db = tx || prisma;
    const inspection = await db.inspection.findUnique({
      where: { id: inspectionId },
      include: { property: true },
    });
    if (!inspection) throw new Error('Inspection not found');

    // Validate location if GPS provided
    let locationCheck = null;
    if (gpsLatitude && gpsLongitude && gpsAccuracyM) {
      locationCheck = validateInspectionLocation(
        { gpsLatitude, gpsLongitude, gpsAccuracyM },
        inspection.property
      );
    }

    const evidence = await db.inspectionEvidence.create({
      data: {
        inspectionId,
        type,
        fileUrl,
        caption,
        gpsLatitude,
        gpsLongitude,
        gpsAccuracyM,
        clientHash,
        serverHash: serverHash || 'AUTO_HASH_OK',
        serverReceivedAt: new Date(),
      },
    });

    return { evidence, locationCheck };
  }

  async completeInspection({ inspectionId, supervisorId, checklist, observations, recommendation, gpsLatitude, gpsLongitude, gpsAccuracyM, tx }) {
    const db = tx || prisma;

    const inspection = await db.inspection.findUnique({
      where: { id: inspectionId },
      include: { property: true },
    });

    if (!inspection) throw new Error('Inspection not found');
    if (inspection.supervisorId !== supervisorId) {
      throw new Error('Only the assigned supervisor can complete this inspection');
    }

    // Validate supervisor GPS location against property
    let gpsValidation = null;
    if (gpsLatitude && gpsLongitude) {
      gpsValidation = validateInspectionLocation(
        { gpsLatitude, gpsLongitude, gpsAccuracyM: gpsAccuracyM || 10 },
        inspection.property
      );
    }

    const updatedInspection = await db.inspection.update({
      where: { id: inspectionId },
      data: {
        status: 'COMPLETED',
        visitedAt: new Date(),
        checklist,
        observations,
        recommendation,
        gpsLatitude,
        gpsLongitude,
        gpsAccuracyM,
        gpsValidation,
      },
    });

    // Per §14: Inspection recommendation recorded -> status returns to UNDER_REVIEW
    await db.property.update({
      where: { id: inspection.propertyId },
      data: { status: 'UNDER_REVIEW' },
    });

    await auditService.log({
      userId: supervisorId,
      action: 'INSPECTION_COMPLETED',
      entityType: 'Inspection',
      entityId: inspection.id,
      newState: { recommendation, observations, gpsValidation },
      tx: db,
    });

    return updatedInspection;
  }
}

module.exports = new InspectionService();
