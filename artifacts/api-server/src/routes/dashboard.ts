import { Router, type IRouter } from "express";
import { eq, sql } from "drizzle-orm";
import { db, usersTable, groupsTable, membersTable, paymentsTable } from "@workspace/db";
import { authMiddleware } from "../lib/auth";

const router: IRouter = Router();

router.get("/dashboard/summary", authMiddleware, async (req, res): Promise<void> => {
  const userId = (req as any).userId;

  const userGroups = await db
    .select({
      id: groupsTable.id,
      name: groupsTable.name,
      monthlyAmount: groupsTable.monthlyAmount,
      currentMonth: groupsTable.currentMonth,
      isComplete: groupsTable.isComplete,
    })
    .from(groupsTable)
    .innerJoin(membersTable, eq(membersTable.groupId, groupsTable.id))
    .where(eq(membersTable.userId, userId));

  const totalGroups = userGroups.length;
  const activeGroups = userGroups.filter((g) => !g.isComplete).length;

  const userPayments = await db
    .select({
      amount: paymentsTable.amount,
      month: paymentsTable.month,
      paidAt: paymentsTable.paidAt,
      groupId: paymentsTable.groupId,
      groupName: groupsTable.name,
    })
    .from(paymentsTable)
    .innerJoin(groupsTable, eq(groupsTable.id, paymentsTable.groupId))
    .where(eq(paymentsTable.userId, userId));

  const totalPaid = userPayments.reduce((sum, p) => sum + Number(p.amount), 0);

  let totalDue = 0;
  for (const group of userGroups) {
    const paidForGroup = userPayments
      .filter((p) => p.groupId === group.id)
      .reduce((sum, p) => sum + Number(p.amount), 0);
    const expectedForGroup = group.currentMonth * Number(group.monthlyAmount);
    totalDue += Math.max(0, expectedForGroup - paidForGroup);
  }

  const recentPayments = userPayments
    .sort((a, b) => b.paidAt.getTime() - a.paidAt.getTime())
    .slice(0, 5)
    .map((p) => ({
      groupName: p.groupName,
      amount: Number(p.amount),
      month: p.month,
      paidAt: p.paidAt.toISOString(),
    }));

  const upcomingDues = userGroups
    .filter((g) => !g.isComplete)
    .map((g) => {
      const paidMonths = userPayments
        .filter((p) => p.groupId === g.id)
        .map((p) => p.month);
      const paid = paidMonths.includes(g.currentMonth);
      return {
        groupId: g.id,
        groupName: g.name,
        monthlyAmount: Number(g.monthlyAmount),
        currentMonth: g.currentMonth,
        paid,
      };
    });

  res.json({
    totalGroups,
    activeGroups,
    totalPaid,
    totalDue,
    recentPayments,
    upcomingDues,
  });
});

export default router;
