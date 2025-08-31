"use client";

import type { FC } from 'react';
import type { Activity } from '@/lib/types';
import { useForm, type SubmitHandler } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { z } from 'zod';
import { format } from 'date-fns';
import { id } from 'date-fns/locale';

import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/components/ui/card";
import { Form, FormControl, FormField, FormItem, FormLabel, FormMessage } from "@/components/ui/form";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { Popover, PopoverContent, PopoverTrigger } from "@/components/ui/popover";
import { Calendar } from "@/components/ui/calendar";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { CalendarIcon, MapPin, PlusCircle, Trash2, Users, Trees, Trash, User } from 'lucide-react';
import { cn } from '@/lib/utils';
import { useToast } from "@/hooks/use-toast";


interface ActivityLogTabProps {
  activities: Activity[];
  onAddActivity: (activity: Omit<Activity, 'id' | 'createdAt'>) => void;
  onDeleteActivity: (id: string) => void;
}

const activitySchema = z.object({
  date: z.date({ required_error: "Tanggal wajib diisi." }),
  description: z.string().min(10, "Deskripsi minimal 10 karakter."),
  location: z.string().min(3, "Lokasi minimal 3 karakter."),
  motivatorName: z.string().min(3, "Nama motivator minimal 3 karakter."),
  peopleInvolved: z.coerce.number().min(0, "Jumlah orang tidak boleh negatif.").default(0),
  treesPlanted: z.coerce.number().min(0, "Jumlah pohon tidak boleh negatif.").default(0),
  wasteCollected: z.coerce.number().min(0, "Jumlah sampah tidak boleh negatif.").default(0),
});

type ActivityFormData = z.infer<typeof activitySchema>;

const ActivityLogTab: FC<ActivityLogTabProps> = ({ activities, onAddActivity, onDeleteActivity }) => {
  const { toast } = useToast();
  const form = useForm<ActivityFormData>({
    resolver: zodResolver(activitySchema),
    defaultValues: {
      date: new Date(),
      description: '',
      location: '',
      motivatorName: '',
      peopleInvolved: 0,
      treesPlanted: 0,
      wasteCollected: 0,
    }
  });

  const onSubmit: SubmitHandler<ActivityFormData> = (data) => {
    onAddActivity(data);
    toast({
      title: "Sukses!",
      description: "Aktivitas baru berhasil ditambahkan.",
    });
    form.reset();
  };

  return (
    <div className="grid gap-6 md:grid-cols-3">
      <div className="md:col-span-1">
        <Card>
          <CardHeader>
            <CardTitle>Catat Aktivitas Baru</CardTitle>
            <CardDescription>Isi detail kegiatan yang telah dilakukan.</CardDescription>
          </CardHeader>
          <CardContent>
            <Form {...form}>
              <form onSubmit={form.handleSubmit(onSubmit)} className="space-y-6">
                <FormField
                  control={form.control}
                  name="description"
                  render={({ field }) => (
                    <FormItem>
                      <FormLabel>Deskripsi Aktivitas</FormLabel>
                      <FormControl>
                        <Textarea placeholder="Contoh: Penanaman 100 pohon di..." {...field} />
                      </FormControl>
                      <FormMessage />
                    </FormItem>
                  )}
                />

                <FormField
                  control={form.control}
                  name="motivatorName"
                  render={({ field }) => (
                    <FormItem>
                      <FormLabel>Nama Motivator</FormLabel>
                       <FormControl>
                        <div className="relative">
                          <User className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" />
                          <Input placeholder="Contoh: Budi Santoso" className="pl-9" {...field} />
                        </div>
                      </FormControl>
                      <FormMessage />
                    </FormItem>
                  )}
                />

                <FormField
                  control={form.control}
                  name="date"
                  render={({ field }) => (
                    <FormItem className="flex flex-col">
                      <FormLabel>Tanggal Aktivitas</FormLabel>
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
                            disabled={(date) => date > new Date() || date < new Date("1900-01-01")}
                            initialFocus
                          />
                        </PopoverContent>
                      </Popover>
                      <FormMessage />
                    </FormItem>
                  )}
                />

                <FormField
                  control={form.control}
                  name="location"
                  render={({ field }) => (
                    <FormItem>
                      <FormLabel>Lokasi</FormLabel>
                      <FormControl>
                        <div className="relative">
                          <MapPin className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" />
                          <Input placeholder="Contoh: Taman Kota" className="pl-9" {...field} />
                        </div>
                      </FormControl>
                      <FormMessage />
                    </FormItem>
                  )}
                />

                <div className="grid grid-cols-2 gap-4">
                  <FormField
                    control={form.control}
                    name="peopleInvolved"
                    render={({ field }) => (
                      <FormItem>
                        <FormLabel>Orang Terlibat</FormLabel>
                        <FormControl>
                          <div className="relative">
                            <Users className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" />
                            <Input type="number" className="pl-9" {...field} />
                          </div>
                        </FormControl>
                        <FormMessage />
                      </FormItem>
                    )}
                  />
                  <FormField
                    control={form.control}
                    name="treesPlanted"
                    render={({ field }) => (
                      <FormItem>
                        <FormLabel>Pohon Ditanam</FormLabel>
                        <FormControl>
                         <div className="relative">
                            <Trees className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" />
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
                    name="wasteCollected"
                    render={({ field }) => (
                      <FormItem>
                        <FormLabel>Sampah Terkumpul (kg)</FormLabel>
                        <FormControl>
                         <div className="relative">
                            <Trash className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" />
                            <Input type="number" placeholder="Dalam kg" className="pl-9" {...field} />
                          </div>
                        </FormControl>
                        <FormMessage />
                      </FormItem>
                    )}
                  />

                <Button type="submit" className="w-full" disabled={form.formState.isSubmitting}>
                  <PlusCircle className="mr-2 h-4 w-4" /> Tambah Aktivitas
                </Button>
              </form>
            </Form>
          </CardContent>
        </Card>
      </div>
      <div className="md:col-span-2">
        <Card>
          <CardHeader>
            <CardTitle>Riwayat Aktivitas</CardTitle>
            <CardDescription>Daftar semua kegiatan yang telah dicatat.</CardDescription>
          </CardHeader>
          <CardContent>
            <div className="relative w-full overflow-auto border rounded-md">
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead>Tanggal</TableHead>
                  <TableHead>Deskripsi</TableHead>
                  <TableHead>Motivator</TableHead>
                  <TableHead>Lokasi</TableHead>
                  <TableHead className="text-center">Orang</TableHead>
                  <TableHead className="text-center">Pohon</TableHead>
                  <TableHead className="text-center">Sampah (kg)</TableHead>
                  <TableHead className="text-right">Aksi</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {activities.length > 0 ? (
                  activities.sort((a,b) => b.date.getTime() - a.date.getTime()).map((activity) => (
                    <TableRow key={activity.id}>
                      <TableCell className="font-medium whitespace-nowrap">{format(activity.date, 'd MMM yyyy')}</TableCell>
                      <TableCell className="max-w-[250px] truncate">{activity.description}</TableCell>
                      <TableCell>{activity.motivatorName}</TableCell>
                      <TableCell>{activity.location}</TableCell>
                      <TableCell className="text-center">{activity.peopleInvolved}</TableCell>
                      <TableCell className="text-center">{activity.treesPlanted}</TableCell>
                      <TableCell className="text-center">{activity.wasteCollected}</TableCell>
                      <TableCell className="text-right">
                        <Button variant="ghost" size="icon" onClick={() => onDeleteActivity(activity.id)}>
                          <Trash2 className="h-4 w-4 text-destructive" />
                        </Button>
                      </TableCell>
                    </TableRow>
                  ))
                ) : (
                  <TableRow>
                    <TableCell colSpan={8} className="h-24 text-center">
                      Belum ada aktivitas yang dicatat.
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

export default ActivityLogTab;
