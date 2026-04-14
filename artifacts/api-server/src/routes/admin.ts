import { Router, type IRouter } from "express";
import { eq, sql } from "drizzle-orm";
import { db, usersTable, groupsTable, membersTable, paymentsTable } from "@workspace/db";
import { AdminLoginBody, AdminAdjustPaymentBody, AdminForceCompleteBody } from "@workspace/api-zod";
import { signToken, authMiddleware, adminMiddleware } from "../lib/auth";

const router: IRouter = Router();

router.post("/admin/login", async (req, res): Promise<void> => {
  const parsed = AdminLoginBody.safeParse(req.body);
  if (!parsed.success) {
    res.status(400).json({ error: parsed.error.message });
    return;
  }

  const { phone, adminKey } = parsed.data;

  if (adminKey !== process.env.ADMIN_SECRET_KEY) {
    res.status(401).json({ error: "Access denied" });
    return;
  }

  const [user] = await db.select().from(usersTable).where(eq(usersTable.phone, phone));
  if (!user || !user.isAdmin) {
    res.status(401).json({ error: "Access denied" });
    return;
  }

  const token = signToken({ userId: user.id, role: "admin" }, "2h");
  res.json({ token });
});

router.get("/admin/stats", authMiddleware, adminMiddleware, async (_req, res): Promise<void> => {
  const [userCount] = await db.select({ count: sql<number>`count(*)::int` }).from(usersTable);
  const [groupCount] = await db.select({ count: sql<number>`count(*)::int` }).from(groupsTable);
  const [activeCount] = await db
    .select({ count: sql<number>`count(*)::int` })
    .from(groupsTable)
    .where(eq(groupsTable.isComplete, false));
  const [completedCount] = await db
    .select({ count: sql<number>`count(*)::int` })
    .from(groupsTable)
    .where(eq(groupsTable.isComplete, true));
  const [paymentSum] = await db
    .select({ total: sql<number>`coalesce(sum(amount::numeric), 0)::float` })
    .from(paymentsTable);

  res.json({
    totalUsers: userCount.count,
    totalGroups: groupCount.count,
    activeGroups: activeCount.count,
    completedGroups: completedCount.count,
    totalPayments: paymentSum.total,
  });
});

router.get("/admin/groups", authMiddleware, adminMiddleware, async (_req, res): Promise<void> => {
  const groups = await db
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
    .from(groupsTable);

  res.json(
    groups.map((g) => ({
      ...g,
      monthlyAmount: Number(g.monthlyAmount),
      startDate: g.startDate?.toISOString(),
      createdAt: g.createdAt.toISOString(),
    }))
  );
});

router.get("/admin/users", authMiddleware, adminMiddleware, async (_req, res): Promise<void> => {
  const users = await db.select().from(usersTable);
  res.json(
    users.map((u) => ({
      id: u.id,
      phone: u.phone,
      name: u.name,
      isAdmin: u.isAdmin,
      createdAt: u.createdAt.toISOString(),
    }))
  );
});

router.post("/admin/adjust-payment", authMiddleware, adminMiddleware, async (req, res): Promise<void> => {
  const parsed = AdminAdjustPaymentBody.safeParse(req.body);
  if (!parsed.success) {
    res.status(400).json({ error: parsed.error.message });
    return;
  }

  const { paymentId, amount } = parsed.data;

  const [payment] = await db
    .update(paymentsTable)
    .set({ amount: String(amount) })
    .where(eq(paymentsTable.id, paymentId))
    .returning();

  if (!payment) {
    res.status(404).json({ error: "Payment not found" });
    return;
  }

  const [user] = await db.select().from(usersTable).where(eq(usersTable.id, payment.userId));

  res.json({
    ...payment,
    amount: Number(payment.amount),
    paidAt: payment.paidAt.toISOString(),
    userName: user?.name,
  });
});

router.post("/admin/force-complete", authMiddleware, adminMiddleware, async (req, res): Promise<void> => {
  const parsed = AdminForceCompleteBody.safeParse(req.body);
  if (!parsed.success) {
    res.status(400).json({ error: parsed.error.message });
    return;
  }

  const { groupId } = parsed.data;

  const [group] = await db
    .update(groupsTable)
    .set({ isComplete: true })
    .where(eq(groupsTable.id, groupId))
    .returning();

  if (!group) {
    res.status(404).json({ error: "Group not found" });
    return;
  }

  const memberCount = await db
    .select({ count: sql<number>`count(*)::int` })
    .from(membersTable)
    .where(eq(membersTable.groupId, groupId));

  res.json({
    ...group,
    monthlyAmount: Number(group.monthlyAmount),
    startDate: group.startDate?.toISOString(),
    createdAt: group.createdAt.toISOString(),
    memberCount: memberCount[0]?.count || 0,
  });
});

export default router;
