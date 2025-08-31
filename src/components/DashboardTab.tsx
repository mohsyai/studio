"use client"

import type { FC } from 'react';
import type { Kpi, GoalProgress, ChartData } from '@/lib/types';
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/components/ui/card"
import { Progress } from "@/components/ui/progress"
import { Bar, BarChart, CartesianGrid, XAxis, YAxis, Tooltip, ResponsiveContainer, Legend } from 'recharts';
import { Trees, Users, Activity as ActivityIcon, Trophy, Calendar, Target as TargetIcon, Trash } from "lucide-react"
import { format } from "date-fns";
import { id } from 'date-fns/locale';

interface DashboardTabProps {
  kpis: Kpi;
  goalProgress: GoalProgress[];
  chartData: ChartData[];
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

const DashboardTab: FC<DashboardTabProps> = ({ kpis, goalProgress, chartData }) => {
  return (
    <div className="space-y-6">
      <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-4">
        <KpiCard title="Pohon Ditanam" value={kpis.totalTrees} icon={<Trees className="h-4 w-4 text-muted-foreground" />} description="Total pohon yang telah ditanam" />
        <KpiCard title="Orang Terlibat" value={kpis.totalPeople} icon={<Users className="h-4 w-4 text-muted-foreground" />} description="Total partisipasi dalam kegiatan" />
        <KpiCard title="Sampah Terkumpul" value={`${kpis.totalWaste} kg`} icon={<Trash className="h-4 w-4 text-muted-foreground" />} description="Total sampah yang berhasil dikelola" />
        <KpiCard title="Total Kegiatan" value={kpis.totalActivities} icon={<ActivityIcon className="h-4 w-4 text-muted-foreground" />} description="Jumlah kegiatan yang telah dilaksanakan" />
      </div>

      <div className="grid gap-6 md:grid-cols-2">
        <Card>
          <CardHeader>
            <CardTitle>Progres Tujuan</CardTitle>
            <CardDescription>Lacak progres Anda terhadap tujuan yang telah ditetapkan.</CardDescription>
          </CardHeader>
          <CardContent className="space-y-4">
            {goalProgress.length > 0 ? goalProgress.map(goal => (
              <div key={goal.id} className="space-y-2">
                <div className="flex justify-between items-baseline">
                  <p className="font-medium">{goal.title}</p>
                  <p className="text-sm text-muted-foreground">{goal.current} / {goal.target}</p>
                </div>
                <Progress value={goal.progress} aria-label={`Progress for ${goal.title}`} />
                 <div className="flex justify-between items-center text-xs text-muted-foreground">
                    <div className="flex items-center">
                        <TargetIcon className="w-3 h-3 mr-1" />
                        <span>Target: {goal.target}</span>
                    </div>
                    <div className="flex items-center">
                        <Calendar className="w-3 h-3 mr-1" />
                        <span>Batas Waktu: {format(goal.deadline, "d MMM yyyy", { locale: id })}</span>
                    </div>
                 </div>
              </div>
            )) : <p className="text-sm text-muted-foreground text-center py-4">Belum ada tujuan yang ditetapkan. Tetapkan tujuan di tab 'Goals'!</p>}
          </CardContent>
        </Card>

        <Card>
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
                    <Bar dataKey="PohonDitanam" fill="hsl(var(--primary))" name="Pohon Ditanam" radius={[4, 4, 0, 0]} />
                    <Bar dataKey="OrangTerlibat" fill="hsl(var(--accent))" name="Orang Terlibat" radius={[4, 4, 0, 0]} />
                </BarChart>
                </ResponsiveContainer>
             ) : <div className="h-[300px] flex items-center justify-center"><p className="text-sm text-muted-foreground text-center py-4">Tidak ada data aktivitas untuk ditampilkan di grafik.</p></div>}
          </CardContent>
        </Card>
      </div>
    </div>
  )
}

export default DashboardTab;