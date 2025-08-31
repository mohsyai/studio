
"use client";

import { useState, useEffect, type FC } from 'react';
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
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { CalendarIcon, PlusCircle, Trash2, Pencil, User } from 'lucide-react';
import { cn } from '@/lib/utils';
import { useToast } from "@/hooks/use-toast";
import { Textarea } from './ui/textarea';
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogTrigger, DialogFooter, DialogClose } from '@/components/ui/dialog';

interface GoalsTabProps {
  goals: Goal[];
  onAddGoal: (goal: Omit<Goal, 'id'>) => void;
  onUpdateGoal: (goal: Goal) => void;
  onDeleteGoal: (id: string) => void;
}

const goalSchema = z.object({
  kordinator: z.string().min(3, "Nama kordinator minimal 3 karakter."),
  tugas: z.string().min(5, "Tugas minimal 5 karakter."),
  namaKegiatan: z.string().min(5, "Nama kegiatan minimal 5 karakter."),
  deadline: z.date({ required_error: "Batas waktu wajib diisi." }),
});

type GoalFormData = z.infer<typeof goalSchema>;

const GoalsTab: FC<GoalsTabProps> = ({ goals, onAddGoal, onUpdateGoal, onDeleteGoal }) => {
  const { toast } = useToast();
  const [editingGoal, setEditingGoal] = useState<Goal | null>(null);
  const [isEditDialogOpen, setIsEditDialogOpen] = useState(false);

  const form = useForm<GoalFormData>({
    resolver: zodResolver(goalSchema),
    defaultValues: {
      kordinator: '',
      tugas: '',
      namaKegiatan: '',
      deadline: new Date(),
    }
  });

  const editForm = useForm<GoalFormData>({
    resolver: zodResolver(goalSchema),
  });

  useEffect(() => {
    if (editingGoal) {
      editForm.reset({
        kordinator: editingGoal.kordinator,
        tugas: editingGoal.tugas,
        namaKegiatan: editingGoal.namaKegiatan,
        deadline: editingGoal.deadline,
      });
    }
  }, [editingGoal, editForm]);

  const handleOpenEditDialog = (goal: Goal) => {
    setEditingGoal(goal);
    setIsEditDialogOpen(true);
  }

  const onSubmit: SubmitHandler<GoalFormData> = (data) => {
    onAddGoal(data);
    toast({
      title: "Sukses!",
      description: "Tugas baru berhasil ditambahkan.",
    });
    form.reset({
        kordinator: '',
        tugas: '',
        namaKegiatan: '',
        deadline: new Date(),
    });
  };
  
  const onEditSubmit: SubmitHandler<GoalFormData> = (data) => {
    if (!editingGoal) return;
    
    onUpdateGoal({ ...editingGoal, ...data });
    toast({
      title: "Sukses!",
      description: "Tugas berhasil diperbarui.",
    });
    setEditingGoal(null);
    setIsEditDialogOpen(false);
  };


  return (
    <div className="grid gap-6 md:grid-cols-3">
      <div className="md:col-span-1">
        <Card>
          <CardHeader>
            <CardTitle>Tetapkan Tugas Baru</CardTitle>
            <CardDescription>Buat tugas baru untuk dikerjakan motivator.</CardDescription>
          </CardHeader>
          <CardContent>
            <Form {...form}>
              <form onSubmit={form.handleSubmit(onSubmit)} className="space-y-6">
                 <FormField
                  control={form.control}
                  name="kordinator"
                  render={({ field }) => (
                    <FormItem>
                      <FormLabel>Kordinator</FormLabel>
                      <FormControl>
                        <div className="relative">
                          <User className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" />
                          <Input placeholder="Nama Kordinator" className="pl-9" {...field} />
                        </div>
                      </FormControl>
                      <FormMessage />
                    </FormItem>
                  )}
                />

                <FormField
                  control={form.control}
                  name="namaKegiatan"
                  render={({ field }) => (
                    <FormItem>
                      <FormLabel>Nama Kegiatan</FormLabel>
                      <FormControl>
                        <Input placeholder="Contoh: Penanaman Pohon Tahap 1" {...field} />
                      </FormControl>
                      <FormMessage />
                    </FormItem>
                  )}
                />

                <FormField
                  control={form.control}
                  name="tugas"
                  render={({ field }) => (
                    <FormItem>
                      <FormLabel>Tugas</FormLabel>
                      <FormControl>
                        <Textarea placeholder="Contoh: Koordinasi dengan komunitas lokal dan siapkan 50 bibit pohon." {...field} />
                      </FormControl>
                      <FormMessage />
                    </FormItem>
                  )}
                />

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
                  <PlusCircle className="mr-2 h-4 w-4" /> Tetapkan Tugas
                </Button>
              </form>
            </Form>
          </CardContent>
        </Card>
      </div>
      <div className="md:col-span-2">
        <Card>
          <CardHeader>
            <CardTitle>Daftar Tugas</CardTitle>
            <CardDescription>Semua tugas yang sedang berjalan.</CardDescription>
          </CardHeader>
          <CardContent>
            <div className="relative w-full overflow-auto border rounded-md">
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead>Kordinator</TableHead>
                  <TableHead>Nama Kegiatan</TableHead>
                  <TableHead>Tugas</TableHead>
                  <TableHead>Batas Waktu</TableHead>
                  <TableHead className="text-right">Aksi</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {goals.length > 0 ? (
                  goals.sort((a,b) => a.deadline.getTime() - b.deadline.getTime()).map((goal) => (
                    <TableRow key={goal.id}>
                      <TableCell className="font-medium">{goal.kordinator}</TableCell>
                      <TableCell className="font-medium">{goal.namaKegiatan}</TableCell>
                      <TableCell className="max-w-[300px] truncate">{goal.tugas}</TableCell>
                      <TableCell className="whitespace-nowrap">{format(goal.deadline, 'd MMM yyyy')}</TableCell>
                      <TableCell className="text-right">
                        <Button variant="ghost" size="icon" onClick={() => handleOpenEditDialog(goal)}>
                          <Pencil className="h-4 w-4" />
                        </Button>
                        <Button variant="ghost" size="icon" onClick={() => onDeleteGoal(goal.id)}>
                          <Trash2 className="h-4 w-4 text-destructive" />
                        </Button>
                      </TableCell>
                    </TableRow>
                  ))
                ) : (
                  <TableRow>
                    <TableCell colSpan={5} className="h-24 text-center">
                      Belum ada tugas yang ditetapkan.
                    </TableCell>
                  </TableRow>
                )}
              </TableBody>
            </Table>
            </div>
          </CardContent>
        </Card>
      </div>
      
       <Dialog open={isEditDialogOpen} onOpenChange={setIsEditDialogOpen}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>Edit Tugas</DialogTitle>
          </DialogHeader>
          <Form {...editForm}>
            <form onSubmit={editForm.handleSubmit(onEditSubmit)} className="space-y-6">
                <FormField
                  control={editForm.control}
                  name="kordinator"
                  render={({ field }) => (
                    <FormItem>
                      <FormLabel>Kordinator</FormLabel>
                       <FormControl>
                        <div className="relative">
                          <User className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" />
                          <Input className="pl-9" {...field} />
                        </div>
                      </FormControl>
                      <FormMessage />
                    </FormItem>
                  )}
                />

               <FormField
                  control={editForm.control}
                  name="namaKegiatan"
                  render={({ field }) => (
                    <FormItem>
                      <FormLabel>Nama Kegiatan</FormLabel>
                      <FormControl>
                        <Input placeholder="Contoh: Penanaman Pohon Tahap 1" {...field} />
                      </FormControl>
                      <FormMessage />
                    </FormItem>
                  )}
                />

                <FormField
                  control={editForm.control}
                  name="tugas"
                  render={({ field }) => (
                    <FormItem>
                      <FormLabel>Tugas</FormLabel>
                      <FormControl>
                        <Textarea placeholder="Contoh: Koordinasi dengan komunitas lokal dan siapkan 50 bibit pohon." {...field} />
                      </FormControl>
                      <FormMessage />
                    </FormItem>
                  )}
                />

                <FormField
                  control={editForm.control}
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
              <DialogFooter>
                <DialogClose asChild>
                  <Button type="button" variant="secondary">Batal</Button>
                </DialogClose>
                <Button type="submit" disabled={editForm.formState.isSubmitting}>Simpan Perubahan</Button>
              </DialogFooter>
            </form>
          </Form>
        </DialogContent>
      </Dialog>
    </div>
  );
};

export default GoalsTab;
