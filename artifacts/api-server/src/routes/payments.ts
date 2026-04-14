import { Router, type IRouter } from "express";
import { eq, and, sql } from "drizzle-orm";
import { db, usersTable, groupsTable, membersTable, paymentsTable } from "@workspace/db";
import { RecordPaymentBody, GetPaymentStatusParams, GetPaymentReportParams } from "@workspace/api-zod";
import { authMiddleware } from "../lib/auth";

const router: IRouter = Router();

router.post("/payments/record", authMiddleware, async (req, res): Promise<void> => {
  const parsed = RecordPaymentBody.safeParse(req.body);
  if (!parsed.success) {
    res.status(400).json({ error: parsed.error.message });
    return;
  }

  const userId = (req as any).userId;
  const { groupId, month, amount } = parsed.data;

  const membership = await db
    .select()
    .from(membersTable)
    .where(and(eq(membersTable.groupId, groupId), eq(membersTable.userId, userId)));

  if (membership.length === 0) {
    res.status(403).json({ error: "You are not a member of this group" });
    return;
  }

  const existing = await db
    .select()
    .from(paymentsTable)
    .where(
      and(
        eq(paymentsTable.groupId, groupId),
        eq(paymentsTable.userId, userId),
        eq(paymentsTable.month, month)
      )
    );

  if (existing.length > 0) {
    res.status(400).json({ error: "Payment already recorded for this month" });
    return;
  }

  const [payment] = await db
    .insert(paymentsTable)
    .values({
      groupId,
      userId,
      month,
      amount: String(amount),
    })
    .returning();

  const [user] = await db.select().from(usersTable).where(eq(usersTable.id, userId));

  res.status(201).json({
    ...payment,
    amount: Number(payment.amount),
    paidAt: payment.paidAt.toISOString(),
    userName: user?.name,
  });
});

router.get("/payments/status/:groupId", authMiddleware, async (req, res): Promise<void> => {
  const params = GetPaymentStatusParams.safeParse(req.params);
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
      userId: membersTable.userId,
      userName: usersTable.name,
    })
    .from(membersTable)
    .innerJoin(usersTable, eq(usersTable.id, membersTable.userId))
    .where(eq(membersTable.groupId, groupId));

  const payments = await db
    .select()
    .from(paymentsTable)
    .where(eq(paymentsTable.groupId, groupId));

  const statuses: any[] = [];
  for (const member of members) {
    for (let month = 1; month <= group.currentMonth; month++) {
      const payment = payments.find(
        (p) => p.userId === member.userId && p.month === month
      );
      statuses.push({
        userId: member.userId,
        userName: member.userName,
        month,
        paid: !!payment,
        amount: payment ? Number(payment.amount) : null,
        paidAt: payment ? payment.paidAt.toISOString() : null,
      });
    }
  }

  res.json(statuses);
});

router.get("/payments/report/:groupId", authMiddleware, async (req, res): Promise<void> => {
  const params = GetPaymentReportParams.safeParse(req.params);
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
    .select()
    .from(membersTable)
    .where(eq(membersTable.groupId, groupId));

  const payments = await db
    .select()
    .from(paymentsTable)
    .where(eq(paymentsTable.groupId, groupId));

  const totalExpected = members.length * group.currentMonth * Number(group.monthlyAmount);
  const totalCollected = payments.reduce((sum, p) => sum + Number(p.amount), 0);

  const monthlyBreakdown: any[] = [];
  for (let month = 1; month <= group.currentMonth; month++) {
    const monthPayments = payments.filter((p) => p.month === month);
    monthlyBreakdown.push({
      month,
      collected: monthPayments.reduce((sum, p) => sum + Number(p.amount), 0),
      expected: members.length * Number(group.monthlyAmount),
      paidCount: monthPayments.length,
      totalCount: members.length,
    });
  }

  res.json({
    groupId: group.id,
    groupName: group.name,
    totalCollected,
    totalExpected,
    completionPercentage: totalExpected > 0 ? (totalCollected / totalExpected) * 100 : 0,
    monthlyBreakdown,
  });
});

export default router;
