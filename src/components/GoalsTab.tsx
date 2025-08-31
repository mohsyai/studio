"use client";

import type { FC } from 'react';
import type { Goal } from '@/lib/types';
import { useForm, type SubmitHandler } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { z } from 'zod';
import { format } from 'date-fns';
import { id } from 'date-fns/locale';

import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/components/ui/card";
import { Form, FormControl, FormField, FormItem, FormLabel, FormMessage } from "@/components/ui/form";
import { Input } from "@/components/ui/input";
import { Popover, PopoverContent, PopoverTrigger } from "@/components/ui/popover";
import { Calendar } from "@/components/ui/calendar";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { CalendarIcon, Target, PlusCircle, Trash2, Trophy } from 'lucide-react';
import { cn } from '@/lib/utils';
import { useToast } from "@/hooks/use-toast";


interface GoalsTabProps {
  goals: Goal[];
  onAddGoal: (goal: Omit<Goal, 'id'>) => void;
  onDeleteGoal: (id: string) => void;
}

const goalSchema = z.object({
  title: z.string().min(5, "Judul minimal 5 karakter."),
  metric: z.enum(['treesPlanted', 'peopleInvolved', 'eventsOrganized', 'wasteCollected'], { required_error: "Metrik wajib dipilih." }),
  target: z.coerce.number().min(1, "Target minimal 1."),
  deadline: z.date({ required_error: "Batas waktu wajib diisi." }),
});

type GoalFormData = z.infer<typeof goalSchema>;

const metricLabels = {
  treesPlanted: 'Pohon Ditanam',
  peopleInvolved: 'Orang Terlibat',
  eventsOrganized: 'Acara Diselenggarakan',
  wasteCollected: 'Sampah Terkumpul (kg)',
};

const GoalsTab: FC<GoalsTabProps> = ({ goals, onAddGoal, onDeleteGoal }) => {
  const { toast } = useToast();
  const form = useForm<GoalFormData>({
    resolver: zodResolver(goalSchema),
    defaultValues: {
      title: '',
      target: 1,
      deadline: new Date(),
    }
  });

  const onSubmit: SubmitHandler<GoalFormData> = (data) => {
    onAddGoal(data);
    toast({
      title: "Sukses!",
      description: "Tujuan baru berhasil ditetapkan.",
    });
    form.reset();
  };

  return (
    <div className="grid gap-6 md:grid-cols-3">
      <div className="md:col-span-1">
        <Card>
          <CardHeader>
            <CardTitle>Tetapkan Tujuan Baru</CardTitle>
            <CardDescription>Buat tujuan SMART untuk melacak progres Anda.</CardDescription>
          </CardHeader>
          <CardContent>
            <Form {...form}>
              <form onSubmit={form.handleSubmit(onSubmit)} className="space-y-6">
                <FormField
                  control={form.control}
                  name="title"
                  render={({ field }) => (
                    <FormItem>
                      <FormLabel>Judul Tujuan</FormLabel>
                      <FormControl>
                        <Input placeholder="Contoh: Tanam 500 Pohon" {...field} />
                      </FormControl>
                      <FormMessage />
                    </FormItem>
                  )}
                />

                <div className="grid grid-cols-2 gap-4">
                  <FormField
                    control={form.control}
                    name="metric"
                    render={({ field }) => (
                      <FormItem>
                        <FormLabel>Metrik</FormLabel>
                        <Select onValueChange={field.onChange} defaultValue={field.value}>
                          <FormControl>
                            <SelectTrigger>
                              <SelectValue placeholder="Pilih metrik" />
                            </SelectTrigger>
                          </FormControl>
                          <SelectContent>
                            <SelectItem value="treesPlanted">Pohon Ditanam</SelectItem>
                            <SelectItem value="peopleInvolved">Orang Terlibat</SelectItem>
                            <SelectItem value="eventsOrganized">Acara</SelectItem>
                            <SelectItem value="wasteCollected">Sampah (kg)</SelectItem>
                          </SelectContent>
                        </Select>
                        <FormMessage />
                      </FormItem>
                    )}
                  />
                  <FormField
                    control={form.control}
                    name="target"
                    render={({ field }) => (
                      <FormItem>
                        <FormLabel>Target</FormLabel>
                        <FormControl>
                           <div className="relative">
                            <Trophy className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" />
                            <Input type="number" className="pl-9" {...field} />
                          </div>
                        </FormControl>
                        <FormMessage />
                      </FormItem>
                    )}
                  />
                </div>

                <FormField
                  control={form.control}
                  name="deadline"
                  render={({ field }) => (
                    <FormItem className="flex flex-col">
                      <FormLabel>Batas Waktu</FormLabel>
                      <Popover>
                        <PopoverTrigger asChild>
                          <FormControl>
                            <Button
                              variant={"outline"}
                              className={cn("pl-3 text-left font-normal", !field.value && "text-muted-foreground")}
                            >
                              {field.value ? (
                                format(field.value, "d MMMM yyyy", { locale: id })
                              ) : (
                                <span>Pilih tanggal</span>
                              )}
                              <CalendarIcon className="ml-auto h-4 w-4 opacity-50" />
                            </Button>
                          </FormControl>
                        </PopoverTrigger>
                        <PopoverContent className="w-auto p-0" align="start">
                          <Calendar
                            mode="single"
                            selected={field.value}
                            onSelect={field.onChange}
                            disabled={(date) => date < new Date()}
                            initialFocus
                          />
                        </PopoverContent>
                      </Popover>
                      <FormMessage />
                    </FormItem>
                  )}
                />

                <Button type="submit" className="w-full" disabled={form.formState.isSubmitting}>
                  <PlusCircle className="mr-2 h-4 w-4" /> Tetapkan Tujuan
                </Button>
              </form>
            </Form>
          </CardContent>
        </Card>
      </div>
      <div className="md:col-span-2">
        <Card>
          <CardHeader>
            <CardTitle>Daftar Tujuan</CardTitle>
            <CardDescription>Semua tujuan yang sedang berjalan.</CardDescription>
          </CardHeader>
          <CardContent>
            <div className="relative w-full overflow-auto border rounded-md">
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead>Tujuan</TableHead>
                  <TableHead>Metrik</TableHead>
                  <TableHead className="text-center">Target</TableHead>
                  <TableHead>Batas Waktu</TableHead>
                  <TableHead className="text-right">Aksi</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {goals.length > 0 ? (
                  goals.sort((a,b) => a.deadline.getTime() - b.deadline.getTime()).map((goal) => (
                    <TableRow key={goal.id}>
                      <TableCell className="font-medium">{goal.title}</TableCell>
                      <TableCell>{metricLabels[goal.metric]}</TableCell>
                      <TableCell className="text-center">{goal.target}</TableCell>
                      <TableCell className="whitespace-nowrap">{format(goal.deadline, 'd MMM yyyy')}</TableCell>
                      <TableCell className="text-right">
                        <Button variant="ghost" size="icon" onClick={() => onDeleteGoal(goal.id)}>
                          <Trash2 className="h-4 w-4 text-destructive" />
                        </Button>
                      </TableCell>
                    </TableRow>
                  ))
                ) : (
                  <TableRow>
                    <TableCell colSpan={5} className="h-24 text-center">
                      Belum ada tujuan yang ditetapkan.
                    </TableCell>
                  </TableRow>
                )}
              </TableBody>
            </Table>
            </div>
          </CardContent>
        </Card>
      </div>
    </div>
  );
};

export default GoalsTab;