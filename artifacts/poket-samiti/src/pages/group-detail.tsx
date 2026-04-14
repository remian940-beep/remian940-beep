import { useState } from "react";
import { useRoute } from "wouter";
import {
  useGetGroupDetails,
  getGetGroupDetailsQueryKey,
  useGetPaymentStatus,
  getGetPaymentStatusQueryKey,
  useGetPaymentReport,
  getGetPaymentReportQueryKey,
  useRecordPayment,
  getGetDashboardSummaryQueryKey,
} from "@workspace/api-client-react";
import { useQueryClient } from "@tanstack/react-query";
import { Layout } from "@/components/layout";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Skeleton } from "@/components/ui/skeleton";
import { Badge } from "@/components/ui/badge";
import { Progress } from "@/components/ui/progress";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { useToast } from "@/hooks/use-toast";
import { useAuthStore } from "@/lib/auth";
import { Users, Wallet, Copy, CheckCircle2, XCircle, TrendingUp } from "lucide-react";

export default function GroupDetailPage() {
  const [, params] = useRoute("/group/:id");
  const groupId = params?.id ? parseInt(params.id, 10) : 0;
  const queryClient = useQueryClient();
  const { toast } = useToast();
  const { user } = useAuthStore();
  const [copiedCode, setCopiedCode] = useState(false);

  const { data: details, isLoading } = useGetGroupDetails(groupId, {
    query: { enabled: !!groupId, queryKey: getGetGroupDetailsQueryKey(groupId) },
  });

  const { data: paymentStatus } = useGetPaymentStatus(groupId, {
    query: { enabled: !!groupId, queryKey: getGetPaymentStatusQueryKey(groupId) },
  });

  const { data: report } = useGetPaymentReport(groupId, {
    query: { enabled: !!groupId, queryKey: getGetPaymentReportQueryKey(groupId) },
  });

  const recordPayment = useRecordPayment();

  const handleRecordPayment = () => {
    if (!details?.group) return;
    recordPayment.mutate(
      {
        data: {
          groupId,
          month: details.group.currentMonth,
          amount: details.group.monthlyAmount,
        },
      },
      {
        onSuccess: () => {
          queryClient.invalidateQueries({ queryKey: getGetGroupDetailsQueryKey(groupId) });
          queryClient.invalidateQueries({ queryKey: getGetPaymentStatusQueryKey(groupId) });
          queryClient.invalidateQueries({ queryKey: getGetPaymentReportQueryKey(groupId) });
          queryClient.invalidateQueries({ queryKey: getGetDashboardSummaryQueryKey() });
          toast({ title: "Payment recorded!" });
        },
        onError: (err: any) => {
          toast({
            title: "Error",
            description: err?.data?.error || "Failed to record payment",
            variant: "destructive",
          });
        },
      }
    );
  };

  const copyInviteCode = () => {
    if (details?.group?.inviteCode) {
      navigator.clipboard.writeText(details.group.inviteCode);
      setCopiedCode(true);
      setTimeout(() => setCopiedCode(false), 2000);
      toast({ title: "Invite code copied!" });
    }
  };

  const userHasPaidCurrentMonth =
    details?.payments?.some(
      (p) => p.userId === user?.id && p.month === details?.group?.currentMonth
    ) ?? false;

  if (isLoading) {
    return (
      <Layout>
        <div className="space-y-6">
          <Skeleton className="h-10 w-64" />
          <Skeleton className="h-48 w-full rounded-xl" />
          <Skeleton className="h-48 w-full rounded-xl" />
        </div>
      </Layout>
    );
  }

  if (!details?.group) {
    return (
      <Layout>
        <div className="text-center py-16">
          <h2 className="text-xl font-semibold text-muted-foreground">Group not found</h2>
        </div>
      </Layout>
    );
  }

  const { group, members, payments } = details;

  return (
    <Layout>
      <div className="space-y-6">
        <header className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
          <div>
            <h1 className="text-3xl font-serif font-bold">{group.name}</h1>
            <p className="text-muted-foreground mt-1">
              Month {group.currentMonth} of {group.totalMembers}
              {group.isComplete && (
                <Badge variant="secondary" className="ml-2">Completed</Badge>
              )}
            </p>
          </div>
          <div className="flex items-center gap-2">
            <Button variant="outline" size="sm" onClick={copyInviteCode} className="gap-2">
              {copiedCode ? <CheckCircle2 className="h-4 w-4" /> : <Copy className="h-4 w-4" />}
              {copiedCode ? "Copied!" : group.inviteCode}
            </Button>
          </div>
        </header>

        <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
          <Card>
            <CardContent className="pt-6 text-center">
              <Wallet className="h-6 w-6 mx-auto mb-2 text-primary" />
              <p className="text-2xl font-bold">{group.monthlyAmount}</p>
              <p className="text-sm text-muted-foreground">per month</p>
            </CardContent>
          </Card>
          <Card>
            <CardContent className="pt-6 text-center">
              <Users className="h-6 w-6 mx-auto mb-2 text-primary" />
              <p className="text-2xl font-bold">{members.length}/{group.totalMembers}</p>
              <p className="text-sm text-muted-foreground">members</p>
            </CardContent>
          </Card>
          <Card>
            <CardContent className="pt-6 text-center">
              <TrendingUp className="h-6 w-6 mx-auto mb-2 text-primary" />
              <p className="text-2xl font-bold">{report?.completionPercentage?.toFixed(0) ?? 0}%</p>
              <p className="text-sm text-muted-foreground">collected</p>
            </CardContent>
          </Card>
        </div>

        {!group.isComplete && !userHasPaidCurrentMonth && (
          <Card className="border-primary/30 bg-primary/5">
            <CardContent className="pt-6 flex flex-col sm:flex-row items-center justify-between gap-4">
              <div>
                <p className="font-semibold">Your payment for Month {group.currentMonth} is due</p>
                <p className="text-sm text-muted-foreground">Amount: {group.monthlyAmount}</p>
              </div>
              <Button onClick={handleRecordPayment} disabled={recordPayment.isPending} className="gap-2">
                <Wallet className="h-4 w-4" />
                {recordPayment.isPending ? "Recording..." : "Record Payment"}
              </Button>
            </CardContent>
          </Card>
        )}

        {userHasPaidCurrentMonth && !group.isComplete && (
          <Card className="border-green-500/30 bg-green-50 dark:bg-green-950/20">
            <CardContent className="pt-6 flex items-center gap-3">
              <CheckCircle2 className="h-5 w-5 text-green-600" />
              <p className="font-medium text-green-800 dark:text-green-200">
                You have paid for Month {group.currentMonth}
              </p>
            </CardContent>
          </Card>
        )}

        {details.currentRecipient && (
          <Card>
            <CardHeader className="pb-2">
              <CardTitle className="text-sm font-medium text-muted-foreground">Current Recipient</CardTitle>
            </CardHeader>
            <CardContent>
              <p className="text-lg font-semibold">{details.currentRecipient.userName}</p>
              <p className="text-sm text-muted-foreground">Slot #{details.currentRecipient.slotNumber}</p>
            </CardContent>
          </Card>
        )}

        {report && (
          <Card>
            <CardHeader>
              <CardTitle className="text-lg">Collection Progress</CardTitle>
              <CardDescription>
                {report.totalCollected.toLocaleString()} / {report.totalExpected.toLocaleString()} collected
              </CardDescription>
            </CardHeader>
            <CardContent>
              <Progress value={report.completionPercentage} className="h-3 mb-4" />
              <div className="space-y-3">
                {report.monthlyBreakdown.map((m) => (
                  <div key={m.month} className="flex items-center justify-between text-sm">
                    <span className="font-medium">Month {m.month}</span>
                    <div className="flex items-center gap-2">
                      <span className="text-muted-foreground">
                        {m.paidCount}/{m.totalCount} paid
                      </span>
                      <span className="font-semibold">{m.collected.toLocaleString()}</span>
                    </div>
                  </div>
                ))}
              </div>
            </CardContent>
          </Card>
        )}

        <Tabs defaultValue="members">
          <TabsList>
            <TabsTrigger value="members">Members ({members.length})</TabsTrigger>
            <TabsTrigger value="payments">Payment Status</TabsTrigger>
          </TabsList>

          <TabsContent value="members" className="mt-4">
            <div className="grid gap-3">
              {members.map((member) => (
                <Card key={member.id}>
                  <CardContent className="py-4 flex items-center justify-between">
                    <div>
                      <p className="font-medium">{member.userName}</p>
                      <p className="text-sm text-muted-foreground">{member.userPhone}</p>
                    </div>
                    <Badge variant="outline">Slot #{member.slotNumber}</Badge>
                  </CardContent>
                </Card>
              ))}
            </div>
          </TabsContent>

          <TabsContent value="payments" className="mt-4">
            <div className="grid gap-3">
              {paymentStatus?.map((status, idx) => (
                <Card key={idx}>
                  <CardContent className="py-4 flex items-center justify-between">
                    <div className="flex items-center gap-3">
                      {status.paid ? (
                        <CheckCircle2 className="h-5 w-5 text-green-600 shrink-0" />
                      ) : (
                        <XCircle className="h-5 w-5 text-destructive shrink-0" />
                      )}
                      <div>
                        <p className="font-medium">{status.userName}</p>
                        <p className="text-sm text-muted-foreground">Month {status.month}</p>
                      </div>
                    </div>
                    <div className="text-right">
                      {status.paid ? (
                        <>
                          <p className="font-semibold text-green-700">{status.amount}</p>
                          <p className="text-xs text-muted-foreground">
                            {status.paidAt ? new Date(status.paidAt).toLocaleDateString() : ""}
                          </p>
                        </>
                      ) : (
                        <Badge variant="destructive">Unpaid</Badge>
                      )}
                    </div>
                  </CardContent>
                </Card>
              ))}
              {(!paymentStatus || paymentStatus.length === 0) && (
                <p className="text-center text-muted-foreground py-8">No payment records yet.</p>
              )}
            </div>
          </TabsContent>
        </Tabs>
      </div>
    </Layout>
  );
}
