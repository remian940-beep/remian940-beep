import { Router, type IRouter } from "express";
import { eq, and, sql } from "drizzle-orm";
import { db, usersTable, groupsTable, membersTable, paymentsTable } from "@workspace/db";
import { CreateGroupBody, JoinGroupBody, GetGroupDetailsParams, GetGroupMembersParams } from "@workspace/api-zod";
import { authMiddleware } from "../lib/auth";
import crypto from "crypto";

const router: IRouter = Router();

function generateInviteCode(): string {
  return crypto.randomBytes(4).toString("hex").toUpperCase();
}

router.get("/groups", authMiddleware, async (req, res): Promise<void> => {
  const userId = (req as any).userId;

  const userGroups = await db
    .select({
      id: groupsTable.id,
      name: groupsTable.name,
      inviteCode: groupsTable.inviteCode,
      monthlyAmount: groupsTable.monthlyAmount,
      totalMembers: groupsTable.totalMembers,
      currentMonth: groupsTable.currentMonth,
      isComplete: groupsTable.isComplete,
      isPremium: groupsTable.isPremium,
      creatorId: groupsTable.creatorId,
      startDate: groupsTable.startDate,
      createdAt: groupsTable.createdAt,
      memberCount: sql<number>`(SELECT count(*) FROM members WHERE members.group_id = ${groupsTable.id})::int`,
    })
    .from(groupsTable)
    .innerJoin(membersTable, eq(membersTable.groupId, groupsTable.id))
    .where(eq(membersTable.userId, userId));

  res.json(
    userGroups.map((g) => ({
      ...g,
      monthlyAmount: Number(g.monthlyAmount),
      startDate: g.startDate?.toISOString(),
      createdAt: g.createdAt.toISOString(),
    }))
  );
});

router.post("/groups", authMiddleware, async (req, res): Promise<void> => {
  const parsed = CreateGroupBody.safeParse(req.body);
  if (!parsed.success) {
    res.status(400).json({ error: parsed.error.message });
    return;
  }

  const userId = (req as any).userId;
  const { name, monthlyAmount, totalMembers, startDate } = parsed.data;
  const inviteCode = generateInviteCode();

  const [group] = await db
    .insert(groupsTable)
    .values({
      name,
      inviteCode,
      monthlyAmount: String(monthlyAmount),
      totalMembers,
      creatorId: userId,
      startDate: startDate ? new Date(startDate) : null,
    })
    .returning();

  await db.insert(membersTable).values({
    userId,
    groupId: group.id,
    slotNumber: 1,
  });

  res.status(201).json({
    ...group,
    monthlyAmount: Number(group.monthlyAmount),
    startDate: group.startDate?.toISOString(),
    createdAt: group.createdAt.toISOString(),
    memberCount: 1,
  });
});

router.get("/groups/:groupId", authMiddleware, async (req, res): Promise<void> => {
  const params = GetGroupDetailsParams.safeParse(req.params);
  if (!params.success) {
    res.status(400).json({ error: params.error.message });
    return;
  }

  const { groupId } = params.data;

  const [group] = await db.select().from(groupsTable).where(eq(groupsTable.id, groupId));
  if (!group) {
    res.status(404).json({ error: "Group not found" });
    return;
  }

  const members = await db
    .select({
      id: membersTable.id,
      userId: membersTable.userId,
      groupId: membersTable.groupId,
      slotNumber: membersTable.slotNumber,
      userName: usersTable.name,
      userPhone: usersTable.phone,
      joinedAt: membersTable.joinedAt,
    })
    .from(membersTable)
    .innerJoin(usersTable, eq(usersTable.id, membersTable.userId))
    .where(eq(membersTable.groupId, groupId));

  const payments = await db
    .select({
      id: paymentsTable.id,
      groupId: paymentsTable.groupId,
      userId: paymentsTable.userId,
      month: paymentsTable.month,
      amount: paymentsTable.amount,
      paidAt: paymentsTable.paidAt,
      userName: usersTable.name,
    })
    .from(paymentsTable)
    .innerJoin(usersTable, eq(usersTable.id, paymentsTable.userId))
    .where(eq(paymentsTable.groupId, groupId));

  const currentRecipient = members.find((m) => m.slotNumber === group.currentMonth) || null;

  res.json({
    group: {
      ...group,
      monthlyAmount: Number(group.monthlyAmount),
      startDate: group.startDate?.toISOString(),
      createdAt: group.createdAt.toISOString(),
      memberCount: members.length,
    },
    members: members.map((m) => ({
      ...m,
      joinedAt: m.joinedAt.toISOString(),
    })),
    payments: payments.map((p) => ({
      ...p,
      amount: Number(p.amount),
      paidAt: p.paidAt.toISOString(),
    })),
    currentRecipient: currentRecipient
      ? { ...currentRecipient, joinedAt: currentRecipient.joinedAt.toISOString() }
      : undefined,
  });
});

router.post("/groups/join", authMiddleware, async (req, res): Promise<void> => {
  const parsed = JoinGroupBody.safeParse(req.body);
  if (!parsed.success) {
    res.status(400).json({ error: parsed.error.message });
    return;
  }

  const userId = (req as any).userId;
  const { inviteCode } = parsed.data;

  const [group] = await db.select().from(groupsTable).where(eq(groupsTable.inviteCode, inviteCode));
  if (!group) {
    res.status(404).json({ error: "Invalid invite code" });
    return;
  }

  const existingMember = await db
    .select()
    .from(membersTable)
    .where(and(eq(membersTable.groupId, group.id), eq(membersTable.userId, userId)));

  if (existingMember.length > 0) {
    res.status(400).json({ error: "You are already a member of this group" });
    return;
  }

  const currentMembers = await db
    .select()
    .from(membersTable)
    .where(eq(membersTable.groupId, group.id));

  if (currentMembers.length >= group.totalMembers) {
    res.status(400).json({ error: "Group is full" });
    return;
  }

  await db.insert(membersTable).values({
    userId,
    groupId: group.id,
    slotNumber: currentMembers.length + 1,
  });

  const memberCount = currentMembers.length + 1;

  res.json({
    ...group,
    monthlyAmount: Number(group.monthlyAmount),
    startDate: group.startDate?.toISOString(),
    createdAt: group.createdAt.toISOString(),
    memberCount,
  });
});

router.get("/groups/:groupId/members", authMiddleware, async (req, res): Promise<void> => {
  const params = GetGroupMembersParams.safeParse(req.params);
  if (!params.success) {
    res.status(400).json({ error: params.error.message });
    return;
  }

  const { groupId } = params.data;

  const members = await db
    .select({
      id: membersTable.id,
      userId: membersTable.userId,
      groupId: membersTable.groupId,
      slotNumber: membersTable.slotNumber,
      userName: usersTable.name,
      userPhone: usersTable.phone,
      joinedAt: membersTable.joinedAt,
    })
    .from(membersTable)
    .innerJoin(usersTable, eq(usersTable.id, membersTable.userId))
    .where(eq(membersTable.groupId, groupId));

  res.json(
    members.map((m) => ({
      ...m,
      joinedAt: m.joinedAt.toISOString(),
    }))
  );
});

export default router;
