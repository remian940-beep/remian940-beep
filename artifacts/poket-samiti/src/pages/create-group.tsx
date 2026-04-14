import { useLocation } from "wouter";
import { useCreateGroup, getListGroupsQueryKey, getGetDashboardSummaryQueryKey } from "@workspace/api-client-react";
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

const createGroupSchema = z.object({
  name: z.string().min(2, "Group name must be at least 2 characters"),
  monthlyAmount: z.coerce.number().min(1, "Amount must be at least 1"),
  totalMembers: z.coerce.number().int().min(2, "Must have at least 2 members"),
});

export default function CreateGroupPage() {
  const [, setLocation] = useLocation();
  const queryClient = useQueryClient();
  const createGroup = useCreateGroup();
  const { toast } = useToast();

  const form = useForm<z.infer<typeof createGroupSchema>>({
    resolver: zodResolver(createGroupSchema),
    defaultValues: { name: "", monthlyAmount: 0, totalMembers: 5 },
  });

  const onSubmit = (values: z.infer<typeof createGroupSchema>) => {
    createGroup.mutate(
      { data: { name: values.name, monthlyAmount: values.monthlyAmount, totalMembers: values.totalMembers } },
      {
        onSuccess: (group) => {
          queryClient.invalidateQueries({ queryKey: getListGroupsQueryKey() });
          queryClient.invalidateQueries({ queryKey: getGetDashboardSummaryQueryKey() });
          toast({ title: "Group created!", description: `Share invite code: ${group.inviteCode}` });
          setLocation(`/group/${group.id}`);
        },
        onError: (err: any) => {
          toast({ title: "Error", description: err?.data?.error || "Failed to create group", variant: "destructive" });
        },
      }
    );
  };

  return (
    <Layout>
      <div className="max-w-lg mx-auto">
        <Card>
          <CardHeader>
            <CardTitle className="text-2xl font-serif">Create New Samiti</CardTitle>
            <CardDescription>Start a new savings group. You will be the first member.</CardDescription>
          </CardHeader>
          <CardContent>
            <Form {...form}>
              <form onSubmit={form.handleSubmit(onSubmit)} className="space-y-6">
                <FormField
                  control={form.control}
                  name="name"
                  render={({ field }) => (
                    <FormItem>
                      <FormLabel>Group Name</FormLabel>
                      <FormControl>
                        <Input placeholder="e.g. Family Savings Circle" {...field} />
                      </FormControl>
                      <FormMessage />
                    </FormItem>
                  )}
                />
                <FormField
                  control={form.control}
                  name="monthlyAmount"
                  render={({ field }) => (
                    <FormItem>
                      <FormLabel>Monthly Contribution</FormLabel>
                      <FormControl>
                        <Input type="number" placeholder="500" {...field} />
                      </FormControl>
                      <FormMessage />
                    </FormItem>
                  )}
                />
                <FormField
                  control={form.control}
                  name="totalMembers"
                  render={({ field }) => (
                    <FormItem>
                      <FormLabel>Total Members</FormLabel>
                      <FormControl>
                        <Input type="number" placeholder="10" {...field} />
                      </FormControl>
                      <FormMessage />
                    </FormItem>
                  )}
                />
                <Button type="submit" className="w-full" disabled={createGroup.isPending}>
                  {createGroup.isPending ? "Creating..." : "Create Group"}
                </Button>
              </form>
            </Form>
          </CardContent>
        </Card>
      </div>
    </Layout>
  );
}
