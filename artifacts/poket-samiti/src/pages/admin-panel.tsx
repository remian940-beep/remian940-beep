import { useState } from "react";
import {
  useAdminLogin,
  useGetAdminStats,
  getGetAdminStatsQueryKey,
  useGetAdminGroups,
  getGetAdminGroupsQueryKey,
  useGetAdminUsers,
  getGetAdminUsersQueryKey,
  useAdminAdjustPayment,
  useAdminForceComplete,
} from "@workspace/api-client-react";
import { useQueryClient } from "@tanstack/react-query";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Button } from "@/components/ui/button";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Badge } from "@/components/ui/badge";
import { useToast } from "@/hooks/use-toast";
import { setAuthTokenGetter } from "@workspace/api-client-react";
import { Shield, Users, BarChart3, Wallet } from "lucide-react";

export default function AdminPanelPage() {
  const [adminToken, setAdminToken] = useState<string | null>(
    localStorage.getItem("poket_admin_token")
  );
  const [phone, setPhone] = useState("");
  const [adminKey, setAdminKey] = useState("");
  const { toast } = useToast();
  const queryClient = useQueryClient();

  const adminLogin = useAdminLogin();

  const { data: stats } = useGetAdminStats({
    query: { enabled: !!adminToken, queryKey: getGetAdminStatsQueryKey() },
  });
  const { data: groups } = useGetAdminGroups({
    query: { enabled: !!adminToken, queryKey: getGetAdminGroupsQueryKey() },
  });
  const { data: users } = useGetAdminUsers({
    query: { enabled: !!adminToken, queryKey: getGetAdminUsersQueryKey() },
  });

  const forceComplete = useAdminForceComplete();
  const adjustPayment = useAdminAdjustPayment();

  const handleLogin = (e: React.FormEvent) => {
    e.preventDefault();
    adminLogin.mutate(
      { data: { phone, adminKey } },
      {
        onSuccess: (data) => {
          localStorage.setItem("poket_admin_token", data.token);
          setAdminToken(data.token);
          setAuthTokenGetter(() => localStorage.getItem("poket_admin_token"));
          toast({ title: "Admin access granted" });
        },
        onError: (err: any) => {
          toast({
            title: "Access Denied",
            description: err?.data?.error || "Invalid credentials",
            variant: "destructive",
          });
        },
      }
    );
  };

  const handleLogout = () => {
    localStorage.removeItem("poket_admin_token");
    setAdminToken(null);
    setAuthTokenGetter(() => localStorage.getItem("poket_token"));
  };

  const handleForceComplete = (groupId: number) => {
    forceComplete.mutate(
      { data: { groupId } },
      {
        onSuccess: () => {
          queryClient.invalidateQueries({ queryKey: getGetAdminGroupsQueryKey() });
          queryClient.invalidateQueries({ queryKey: getGetAdminStatsQueryKey() });
          toast({ title: "Group marked as complete" });
        },
        onError: (err: any) => {
          toast({ title: "Error", description: err?.data?.error || "Failed", variant: "destructive" });
        },
      }
    );
  };

  if (!adminToken) {
    return (
      <div className="min-h-screen bg-background flex items-center justify-center p-4">
        <Card className="w-full max-w-md">
          <CardHeader>
            <div className="flex items-center gap-3 mb-2">
              <Shield className="h-8 w-8 text-primary" />
              <CardTitle className="text-2xl font-serif">Admin Access</CardTitle>
            </div>
            <CardDescription>Enter your admin credentials to access the control panel.</CardDescription>
          </CardHeader>
          <CardContent>
            <form onSubmit={handleLogin} className="space-y-4">
              <div>
                <label className="text-sm font-medium mb-1 block">Phone Number</label>
                <Input
                  type="tel"
                  placeholder="Your admin phone"
                  value={phone}
                  onChange={(e) => setPhone(e.target.value)}
                  required
                />
              </div>
              <div>
                <label className="text-sm font-medium mb-1 block">Admin Key</label>
                <Input
                  type="password"
                  placeholder="Secret admin key"
                  value={adminKey}
                  onChange={(e) => setAdminKey(e.target.value)}
                  required
                />
              </div>
              <Button type="submit" className="w-full" disabled={adminLogin.isPending}>
                {adminLogin.isPending ? "Verifying..." : "Access Panel"}
              </Button>
            </form>
          </CardContent>
        </Card>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-background p-4 md:p-8">
      <div className="max-w-6xl mx-auto space-y-6">
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-3">
            <Shield className="h-6 w-6 text-primary" />
            <h1 className="text-2xl font-serif font-bold">Admin Panel</h1>
          </div>
          <Button variant="outline" size="sm" onClick={handleLogout}>
            Exit Admin
          </Button>
        </div>

        <div className="grid grid-cols-2 md:grid-cols-5 gap-4">
          <Card>
            <CardContent className="pt-6 text-center">
              <Users className="h-5 w-5 mx-auto mb-1 text-muted-foreground" />
              <p className="text-2xl font-bold">{stats?.totalUsers ?? 0}</p>
              <p className="text-xs text-muted-foreground">Users</p>
            </CardContent>
          </Card>
          <Card>
            <CardContent className="pt-6 text-center">
              <BarChart3 className="h-5 w-5 mx-auto mb-1 text-muted-foreground" />
              <p className="text-2xl font-bold">{stats?.totalGroups ?? 0}</p>
              <p className="text-xs text-muted-foreground">Groups</p>
            </CardContent>
          </Card>
          <Card>
            <CardContent className="pt-6 text-center">
              <p className="text-2xl font-bold text-green-600">{stats?.activeGroups ?? 0}</p>
              <p className="text-xs text-muted-foreground">Active</p>
            </CardContent>
          </Card>
          <Card>
            <CardContent className="pt-6 text-center">
              <p className="text-2xl font-bold">{stats?.completedGroups ?? 0}</p>
              <p className="text-xs text-muted-foreground">Completed</p>
            </CardContent>
          </Card>
          <Card>
            <CardContent className="pt-6 text-center">
              <Wallet className="h-5 w-5 mx-auto mb-1 text-muted-foreground" />
              <p className="text-2xl font-bold">{stats?.totalPayments?.toLocaleString() ?? 0}</p>
              <p className="text-xs text-muted-foreground">Payments</p>
            </CardContent>
          </Card>
        </div>

        <Tabs defaultValue="groups">
          <TabsList>
            <TabsTrigger value="groups">All Groups</TabsTrigger>
            <TabsTrigger value="users">All Users</TabsTrigger>
          </TabsList>

          <TabsContent value="groups" className="mt-4">
            <div className="grid gap-3">
              {groups?.map((group) => (
                <Card key={group.id}>
                  <CardContent className="py-4 flex flex-col sm:flex-row items-start sm:items-center justify-between gap-3">
                    <div>
                      <div className="flex items-center gap-2">
                        <p className="font-semibold">{group.name}</p>
                        {group.isComplete ? (
                          <Badge variant="secondary">Complete</Badge>
                        ) : (
                          <Badge>Active</Badge>
                        )}
                      </div>
                      <p className="text-sm text-muted-foreground">
                        Code: {group.inviteCode} | {group.monthlyAmount}/mo | Month {group.currentMonth}/{group.totalMembers} | {group.memberCount ?? 0} members
                      </p>
                    </div>
                    <div className="flex gap-2">
                      {!group.isComplete && (
                        <Button
                          variant="outline"
                          size="sm"
                          onClick={() => handleForceComplete(group.id)}
                          disabled={forceComplete.isPending}
                        >
                          Force Complete
                        </Button>
                      )}
                    </div>
                  </CardContent>
                </Card>
              ))}
              {(!groups || groups.length === 0) && (
                <p className="text-center text-muted-foreground py-8">No groups found.</p>
              )}
            </div>
          </TabsContent>

          <TabsContent value="users" className="mt-4">
            <div className="grid gap-3">
              {users?.map((u) => (
                <Card key={u.id}>
                  <CardContent className="py-4 flex items-center justify-between">
                    <div>
                      <p className="font-semibold">{u.name}</p>
                      <p className="text-sm text-muted-foreground">{u.phone}</p>
                    </div>
                    <div className="flex items-center gap-2">
                      {u.isAdmin && <Badge>Admin</Badge>}
                      <span className="text-xs text-muted-foreground">
                        {new Date(u.createdAt).toLocaleDateString()}
                      </span>
                    </div>
                  </CardContent>
                </Card>
              ))}
              {(!users || users.length === 0) && (
                <p className="text-center text-muted-foreground py-8">No users found.</p>
              )}
            </div>
          </TabsContent>
        </Tabs>
      </div>
    </div>
  );
}
