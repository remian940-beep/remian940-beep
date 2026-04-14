import { useLocation } from "wouter";
import { useJoinGroup, getListGroupsQueryKey, getGetDashboardSummaryQueryKey } from "@workspace/api-client-react";
import { useQueryClient } from "@tanstack/react-query";
import { z } from "zod";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { Form, FormControl, FormField, FormItem, FormLabel, FormMessage } from "@/components/ui/form";
import { Input } from "@/components/ui/input";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Layout } from "@/components/layout";
import { useToast } from "@/hooks/use-toast";

const joinGroupSchema = z.object({
  inviteCode: z.string().min(1, "Invite code is required"),
});

export default function JoinGroupPage() {
  const [, setLocation] = useLocation();
  const queryClient = useQueryClient();
  const joinGroup = useJoinGroup();
  const { toast } = useToast();

  const form = useForm<z.infer<typeof joinGroupSchema>>({
    resolver: zodResolver(joinGroupSchema),
    defaultValues: { inviteCode: "" },
  });

  const onSubmit = (values: z.infer<typeof joinGroupSchema>) => {
    joinGroup.mutate(
      { data: { inviteCode: values.inviteCode.trim().toUpperCase() } },
      {
        onSuccess: (group) => {
          queryClient.invalidateQueries({ queryKey: getListGroupsQueryKey() });
          queryClient.invalidateQueries({ queryKey: getGetDashboardSummaryQueryKey() });
          toast({ title: "Joined!", description: `You joined ${group.name}` });
          setLocation(`/group/${group.id}`);
        },
        onError: (err: any) => {
          toast({ title: "Error", description: err?.data?.error || "Failed to join group", variant: "destructive" });
        },
      }
    );
  };

  return (
    <Layout>
      <div className="max-w-lg mx-auto">
        <Card>
          <CardHeader>
            <CardTitle className="text-2xl font-serif">Join a Samiti</CardTitle>
            <CardDescription>Enter the invite code shared by your group creator.</CardDescription>
          </CardHeader>
          <CardContent>
            <Form {...form}>
              <form onSubmit={form.handleSubmit(onSubmit)} className="space-y-6">
                <FormField
                  control={form.control}
                  name="inviteCode"
                  render={({ field }) => (
                    <FormItem>
                      <FormLabel>Invite Code</FormLabel>
                      <FormControl>
                        <Input placeholder="e.g. A1B2C3D4" className="uppercase tracking-widest text-center text-lg" {...field} />
                      </FormControl>
                      <FormMessage />
                    </FormItem>
                  )}
                />
                <Button type="submit" className="w-full" disabled={joinGroup.isPending}>
                  {joinGroup.isPending ? "Joining..." : "Join Group"}
                </Button>
              </form>
            </Form>
          </CardContent>
        </Card>
      </div>
    </Layout>
  );
}
