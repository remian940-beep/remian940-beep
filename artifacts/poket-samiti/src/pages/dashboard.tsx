import { useGetDashboardSummary, useListGroups } from "@workspace/api-client-react";
import { Layout } from "@/components/layout";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Skeleton } from "@/components/ui/skeleton";
import { Link } from "wouter";
import { ArrowRight, Wallet, Users, AlertCircle, CheckCircle2 } from "lucide-react";
import { Button } from "@/components/ui/button";

export default function DashboardPage() {
  const { data: summary, isLoading: isLoadingSummary } = useGetDashboardSummary();
  const { data: groups, isLoading: isLoadingGroups } = useListGroups();

  return (
    <Layout>
      <div className="space-y-8">
        <header>
          <h1 className="text-3xl font-serif font-bold text-foreground">Dashboard</h1>
          <p className="text-muted-foreground mt-1">Overview of your savings and groups.</p>
        </header>

        {/* Summary Stats */}
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4">
          <Card>
            <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
              <CardTitle className="text-sm font-medium">Total Groups</CardTitle>
              <Users className="h-4 w-4 text-muted-foreground" />
            </CardHeader>
            <CardContent>
              {isLoadingSummary ? <Skeleton className="h-8 w-16" /> : (
                <div className="text-2xl font-bold">{summary?.totalGroups || 0}</div>
              )}
            </CardContent>
          </Card>
          <Card>
            <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
              <CardTitle className="text-sm font-medium">Active Groups</CardTitle>
              <CheckCircle2 className="h-4 w-4 text-primary" />
            </CardHeader>
            <CardContent>
              {isLoadingSummary ? <Skeleton className="h-8 w-16" /> : (
                <div className="text-2xl font-bold">{summary?.activeGroups || 0}</div>
              )}
            </CardContent>
          </Card>
          <Card>
            <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
              <CardTitle className="text-sm font-medium">Total Paid</CardTitle>
              <Wallet className="h-4 w-4 text-muted-foreground" />
            </CardHeader>
            <CardContent>
              {isLoadingSummary ? <Skeleton className="h-8 w-24" /> : (
                <div className="text-2xl font-bold">${summary?.totalPaid?.toLocaleString() || 0}</div>
              )}
            </CardContent>
          </Card>
          <Card>
            <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
              <CardTitle className="text-sm font-medium">Total Due</CardTitle>
              <AlertCircle className="h-4 w-4 text-destructive" />
            </CardHeader>
            <CardContent>
              {isLoadingSummary ? <Skeleton className="h-8 w-24" /> : (
                <div className="text-2xl font-bold text-destructive">${summary?.totalDue?.toLocaleString() || 0}</div>
              )}
            </CardContent>
          </Card>
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
          <div className="lg:col-span-2 space-y-6">
            <div>
              <div className="flex items-center justify-between mb-4">
                <h2 className="text-xl font-serif font-semibold">Your Groups</h2>
                <Link href="/create">
                  <Button variant="outline" size="sm">Create New</Button>
                </Link>
              </div>
              
              {isLoadingGroups ? (
                <div className="space-y-4">
                  {[1, 2, 3].map(i => <Skeleton key={i} className="h-24 w-full rounded-xl" />)}
                </div>
              ) : groups?.length === 0 ? (
                <Card className="bg-muted/50 border-dashed">
                  <CardContent className="flex flex-col items-center justify-center p-8 text-center">
                    <Users className="h-12 w-12 text-muted-foreground mb-4 opacity-50" />
                    <h3 className="text-lg font-medium mb-2">No groups yet</h3>
                    <p className="text-muted-foreground mb-4 max-w-sm">You haven't joined any samiti groups. Create one or join an existing one to start saving.</p>
                    <div className="flex gap-4">
                      <Link href="/create">
                        <Button>Create Group</Button>
                      </Link>
                      <Link href="/join">
                        <Button variant="secondary">Join Group</Button>
                      </Link>
                    </div>
                  </CardContent>
                </Card>
              ) : (
                <div className="grid gap-4 sm:grid-cols-2">
                  {groups?.map(group => (
                    <Card key={group.id} className="hover-elevate transition-all">
                      <CardHeader className="pb-2">
                        <div className="flex justify-between items-start">
                          <CardTitle className="text-lg">{group.name}</CardTitle>
                          <span className="inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-medium bg-primary/10 text-primary">
                            ${group.monthlyAmount}/mo
                          </span>
                        </div>
                        <CardDescription>
                          Month {group.currentMonth} of {group.totalMembers}
                        </CardDescription>
                      </CardHeader>
                      <CardContent>
                        <div className="flex items-center justify-between mt-2">
                          <div className="text-sm text-muted-foreground">
                            {group.memberCount || 0}/{group.totalMembers} members
                          </div>
                          <Link href={`/group/${group.id}`}>
                            <Button variant="ghost" size="sm" className="gap-2">
                              View <ArrowRight className="h-4 w-4" />
                            </Button>
                          </Link>
                        </div>
                      </CardContent>
                    </Card>
                  ))}
                </div>
              )}
            </div>
          </div>

          <div className="space-y-8">
            <Card>
              <CardHeader>
                <CardTitle className="text-lg">Upcoming Dues</CardTitle>
              </CardHeader>
              <CardContent>
                {isLoadingSummary ? (
                   <div className="space-y-4">
                    {[1, 2].map(i => <Skeleton key={i} className="h-12 w-full" />)}
                  </div>
                ) : summary?.upcomingDues?.length === 0 ? (
                  <p className="text-sm text-muted-foreground text-center py-4">No upcoming dues.</p>
                ) : (
                  <div className="space-y-4">
                    {summary?.upcomingDues?.map((due, idx) => (
                      <div key={idx} className="flex items-center justify-between p-3 rounded-lg border bg-card">
                        <div>
                          <p className="font-medium">{due.groupName}</p>
                          <p className="text-xs text-muted-foreground">Month {due.currentMonth}</p>
                        </div>
                        <div className="text-right">
                          <p className="font-bold text-destructive">${due.monthlyAmount}</p>
                          <Link href={`/group/${due.groupId}`}>
                            <Button variant="link" size="sm" className="h-auto p-0 text-xs">Pay now</Button>
                          </Link>
                        </div>
                      </div>
                    ))}
                  </div>
                )}
              </CardContent>
            </Card>

            <Card>
              <CardHeader>
                <CardTitle className="text-lg">Recent Payments</CardTitle>
              </CardHeader>
              <CardContent>
                {isLoadingSummary ? (
                   <div className="space-y-4">
                    {[1, 2, 3].map(i => <Skeleton key={i} className="h-12 w-full" />)}
                  </div>
                ) : summary?.recentPayments?.length === 0 ? (
                  <p className="text-sm text-muted-foreground text-center py-4">No recent payments.</p>
                ) : (
                  <div className="space-y-4">
                    {summary?.recentPayments?.map((payment, idx) => (
                      <div key={idx} className="flex items-center justify-between border-b last:border-0 pb-3 last:pb-0">
                        <div>
                          <p className="font-medium text-sm">{payment.groupName}</p>
                          <p className="text-xs text-muted-foreground">Month {payment.month}</p>
                        </div>
                        <div className="text-right">
                          <p className="font-bold text-primary">+${payment.amount}</p>
                          <p className="text-[10px] text-muted-foreground">{new Date(payment.paidAt).toLocaleDateString()}</p>
                        </div>
                      </div>
                    ))}
                  </div>
                )}
              </CardContent>
            </Card>
          </div>
        </div>
      </div>
    </Layout>
  );
}
