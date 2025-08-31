
"use client"

import type { FC } from 'react';
import type { Kpi, Goal, ChartData, Activity, Weighing, User, MotivatorRank } from '@/lib/types';
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/components/ui/card"
import { Bar, BarChart, CartesianGrid, XAxis, YAxis, Tooltip, ResponsiveContainer, Legend } from 'recharts';
import { Users, Activity as ActivityIcon, Calendar, ListChecks, User as UserIcon, Users2, Clock, FileDown, Loader2, Scale, Building, History, Mail, Check, Award, Trophy } from "lucide-react"
import { format, formatDistanceToNow, differenceInDays } from "date-fns";
import { id } from 'date-fns/locale';
import { Avatar, AvatarFallback, AvatarImage } from './ui/avatar';
import { Button } from './ui/button';
import { useRouter } from 'next/navigation';


interface DashboardTabProps {
  kpis: Kpi;
  goals: Goal[];
  chartData: ChartData[];
  currentUser: User;
  activities: Activity[];
  weighings: Weighing[];
  motivatorRanking: MotivatorRank[];
  onDownloadPdf: () => void;
  isDownloading: boolean;
  onMarkGoalAsRead: (goalId: string) => void;
}

const KpiCard: FC<{ title: string; value: string | number; icon: React.ReactNode; description: string }> = ({ title, value, icon, description }) => (
  <Card>
    <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
      <CardTitle className="text-sm font-medium">{title}</CardTitle>
      {icon}
    </CardHeader>
    <CardContent>
      <div className="text-2xl font-bold">{value}</div>
      <p className="text-xs text-muted-foreground">{description}</p>
    </CardContent>
  </Card>
);

const DashboardTab: FC<DashboardTabProps> = ({ kpis, goals, chartData, currentUser, activities, weighings, motivatorRanking, onDownloadPdf, isDownloading, onMarkGoalAsRead }) => {
  const router = useRouter();
  const recentActivities = activities
    .sort((a, b) => b.createdAt.getTime() - a.createdAt.getTime())
    .slice(0, 5);
    
  const recentWeighings = weighings
    .sort((a,b) => b.date.getTime() - a.date.getTime())
    .slice(0, 5);

  const isAdmin = currentUser?.role === 'admin';
  const isManager = currentUser?.role === 'manager';
  const isMotivator = currentUser?.role === 'motivator';
  
  const goalsForDisplay = isMotivator
    ? goals.filter(goal => {
        // Hide goals that are more than 6 days past their deadline
        return differenceInDays(new Date(), goal.deadline) <= 6;
      })
    : goals.sort((a, b) => a.deadline.getTime() - b.deadline.getTime()).slice(0, 5);
    
  const topMotivators = motivatorRanking.slice(0, 5);

  return (
    <div className="space-y-6">
      <div className={`grid gap-4 md:grid-cols-2 ${isAdmin || isManager ? 'lg:grid-cols-4' : (isMotivator ? 'lg:grid-cols-4' : 'lg:grid-cols-3')}`}>
        {(isAdmin || isManager) && (
            <>
                <KpiCard title="Total Pengguna Aktif" value={kpis.totalMotivators} icon={<Users2 className="h-4 w-4 text-muted-foreground" />} description="Motivator & Manager terdaftar" />
                <KpiCard title="Total Kegiatan" value={kpis.totalAllActivities} icon={<ActivityIcon className="h-4 w-4 text-muted-foreground" />} description="Jumlah semua kegiatan pengguna" />
            </>
        )}
        <KpiCard title="Orang Terlibat" value={kpis.totalPeople} icon={<Users className="h-4 w-4 text-muted-foreground" />} description="Total partisipasi dalam kegiatan" />
        
        {isMotivator && (
            <>
                <KpiCard title="Kegiatan Saya" value={kpis.totalActivities} icon={<ActivityIcon className="h-4 w-4 text-muted-foreground" />} description="Jumlah kegiatan yang saya laksanakan" />
                <KpiCard title="Penimbangan" value={kpis.totalWeighings} icon={<Scale className="h-4 w-4 text-muted-foreground" />} description="Jumlah penimbangan telah dilaksanakan" />
                <KpiCard title="Poin Saya" value={kpis.totalPoints} icon={<Award className="h-4 w-4 text-muted-foreground" />} description="Poin dari setiap aktivitas yang dicatat" />
            </>
        )}
      </div>

      <div className="grid gap-6 md:grid-cols-2 lg:grid-cols-3">
        <Card className="lg:col-span-1">
          <CardHeader>
            <CardTitle>Daftar Tugas Mendatang</CardTitle>
            <CardDescription>
                {isMotivator ? "Tugas baru untuk Anda kerjakan." : "Tugas yang perlu segera diselesaikan."}
            </CardDescription>
          </CardHeader>
          <CardContent className="space-y-4">
            {goalsForDisplay.length > 0 ? goalsForDisplay
              .map(goal => (
              <div key={goal.id} className="flex items-start space-x-3">
                <div className="flex-shrink-0">
                  {goal.isRead ? <Check className="w-5 h-5 mt-1 text-green-500"/> : <Mail className="w-5 h-5 mt-1 text-primary"/>}
                </div>
                <div className="flex-1">
                  <p className="font-semibold">{goal.namaKegiatan}</p>
                  <p className="text-sm text-muted-foreground">{goal.tugas}</p>
                   <div className="flex items-center text-xs text-muted-foreground mt-1">
                        <UserIcon className="w-3 h-3 mr-1" />
                        <span>Kordinator: {goal.kordinator}</span>
                    </div>
                   <div className="flex items-center text-xs text-muted-foreground mt-1">
                        <Calendar className="w-3 h-3 mr-1" />
                        <span>Batas Waktu: {format(goal.deadline, "d MMM yyyy", { locale: id })}</span>
                        <span className="mx-1">·</span>
                        <span>{formatDistanceToNow(goal.deadline, { locale: id, addSuffix: true })}</span>
                    </div>
                    {isMotivator && !goal.isRead && (
                        <Button size="sm" variant="outline" className="mt-2" onClick={() => onMarkGoalAsRead(goal.id)}>
                            <Check className="mr-2 h-4 w-4" /> Tandai Sudah Dibaca
                        </Button>
                    )}
                </div>
              </div>
            )) : <p className="text-sm text-muted-foreground text-center py-4">Belum ada tugas yang ditetapkan.</p>}
          </CardContent>
        </Card>

        <Card className="lg:col-span-2">
          <CardHeader>
            <CardTitle>Ringkasan Aktivitas</CardTitle>
            <CardDescription>Kinerja 6 bulan terakhir.</CardDescription>
          </CardHeader>
          <CardContent>
            {chartData.length > 0 ? (
                <ResponsiveContainer width="100%" height={300}>
                <BarChart data={chartData}>
                    <CartesianGrid strokeDasharray="3 3" vertical={false} />
                    <XAxis dataKey="month" stroke="#888888" fontSize={12} tickLine={false} axisLine={false}/>
                    <YAxis stroke="#888888" fontSize={12} tickLine={false} axisLine={false}/>
                    <Tooltip
                        contentStyle={{
                            background: "hsl(var(--card))",
                            border: "1px solid hsl(var(--border))",
                            borderRadius: "var(--radius)",
                        }}
                    />
                    <Legend iconSize={10} />
                    <Bar dataKey="OrangTerlibat" fill="hsl(var(--accent))" name="Orang Terlibat" radius={[4, 4, 0, 0]} />
                </BarChart>
                </ResponsiveContainer>
             ) : <div className="h-[300px] flex items-center justify-center"><p className="text-sm text-muted-foreground text-center py-4">Tidak ada data aktivitas untuk ditampilkan di grafik.</p></div>}
          </CardContent>
        </Card>
      </div>

       {(isAdmin || isManager) && (
        <div className="grid gap-6 md:grid-cols-3">
            <Card className="md:col-span-1">
            <CardHeader>
                <CardTitle>Peringkat Motivator Teratas</CardTitle>
                <CardDescription>Berdasarkan jumlah aktivitas yang dicatat.</CardDescription>
            </CardHeader>
            <CardContent>
                 <div className="space-y-4">
                {topMotivators.length > 0 ? (
                    topMotivators.map((motivator, index) => (
                    <div key={index} className="flex items-center gap-4">
                        <Avatar className="hidden h-9 w-9 sm:flex">
                           <AvatarFallback>{index + 1}</AvatarFallback>
                        </Avatar>
                        <div className="grid gap-1">
                        <p className="text-sm font-medium leading-none">
                            {motivator.name}
                        </p>
                        <p className="text-sm text-muted-foreground flex items-center">
                            {motivator.points} Poin ({motivator.activityCount} Aktivitas)
                        </p>
                        </div>
                        {index === 0 && <Trophy className="w-5 h-5 ml-auto text-amber-400" />}
                    </div>
                    ))
                ) : (
                    <p className="text-sm text-muted-foreground text-center py-4">
                    Belum ada data aktivitas motivator.
                    </p>
                )}
                </div>
            </CardContent>
            </Card>

             <Card className="md:col-span-2">
                <CardHeader className="flex flex-row items-center justify-between">
                    <div>
                        <CardTitle>Aktivitas & Penimbangan Terbaru</CardTitle>
                        <CardDescription>Aktivitas dan penimbangan terakhir oleh pengguna.</CardDescription>
                    </div>
                     <Button variant="outline" size="sm" onClick={onDownloadPdf} disabled={isDownloading}>
                        {isDownloading ? <Loader2 className="mr-2 h-4 w-4 animate-spin" /> : <FileDown className="mr-2 h-4 w-4" />}
                        Unduh Laporan Aktivitas
                    </Button>
                </CardHeader>
                <CardContent className="grid gap-6 md:grid-cols-2">
                    <div className="space-y-4">
                         <h3 className="text-sm font-medium text-muted-foreground">Aktivitas</h3>
                        {recentActivities.length > 0 ? (
                            recentActivities.map((activity) => (
                            <div key={activity.id} className="flex items-center gap-4">
                                <Avatar className="hidden h-9 w-9 sm:flex">
                                    <AvatarImage src={activity.photoUrls?.[0]} />
                                    <AvatarFallback><ActivityIcon className="w-4 h-4" /></AvatarFallback>
                                </Avatar>
                                <div className="grid gap-1">
                                <p className="text-sm font-medium leading-none truncate max-w-[150px] sm:max-w-xs">
                                    {activity.title}
                                </p>
                                <p className="text-sm text-muted-foreground flex items-center">
                                    <UserIcon className="w-3 h-3 mr-1.5" /> {activity.motivatorName}
                                    <Clock className="w-3 h-3 ml-3 mr-1.5" /> {formatDistanceToNow(activity.createdAt, { locale: id, addSuffix: true })}
                                </p>
                                </div>
                            </div>
                            ))
                        ) : (
                            <p className="text-sm text-muted-foreground text-center py-4">
                            Belum ada aktivitas.
                            </p>
                        )}
                    </div>
                    <div className="space-y-4">
                        <div className="flex justify-between items-center">
                         <h3 className="text-sm font-medium text-muted-foreground">Penimbangan</h3>
                          <Button variant="outline" size="sm" onClick={() => router.push('/admin/weighings')}>
                            <History className="mr-2 h-4 w-4" />
                            Lihat Semua
                          </Button>
                        </div>
                        {recentWeighings.length > 0 ? (
                            recentWeighings.map((weighing) => (
                            <div key={weighing.id} className="flex items-center gap-4">
                            <Avatar className="hidden h-9 w-9 sm:flex">
                                <AvatarImage src={weighing.photoUrls?.[0]} />
                                <AvatarFallback><Building className="w-4 h-4" /></AvatarFallback>
                            </Avatar>
                                <div className="grid gap-1">
                                <p className="text-sm font-medium leading-none truncate max-w-[150px] sm:max-w-xs">
                                    Penimbangan di <span className="font-semibold">{weighing.bsuName}</span>
                                </p>
                                <p className="text-sm text-muted-foreground flex items-center">
                                    <UserIcon className="w-3 h-3 mr-1.5" /> {weighing.motivatorName}
                                    <Clock className="w-3 h-3 ml-3 mr-1.5" /> {formatDistanceToNow(weighing.date, { locale: id, addSuffix: true })}
                                </p>
                                </div>
                            </div>
                            ))
                        ) : (
                            <p className="text-sm text-muted-foreground text-center py-4">
                            Belum ada data penimbangan.
                            </p>
                        )}
                    </div>
                </CardContent>
            </Card>
        </div>
      )}
    </div>
  )
}

export default DashboardTab;

    