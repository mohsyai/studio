
"use client";

import { useState, useMemo, useEffect } from 'react';
import type { Activity, Goal, Kpi, ChartData, WastePrice } from '@/lib/types';
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { LayoutDashboard, ClipboardList, Target, Leaf, Trash2 as WasteIcon } from "lucide-react";
import DashboardTab from '@/components/DashboardTab';
import ActivityLogTab from '@/components/ActivityLogTab';
import GoalsTab from '@/components/GoalsTab';
import WastePriceTab from '@/components/WastePriceTab';

const initialActivities: Activity[] = [
  {
    id: '1',
    date: new Date('2023-10-15T09:00:00'),
    title: 'Menyelenggarakan acara penanaman 100 pohon di Taman Kota bersama komunitas lokal dan 50 sukarelawan.',
    location: 'Taman Kota',
    peopleInvolved: 'Ahmad, Budi, Chandra, 50 sukarelawan lainnya',
    motivatorName: 'Budi Santoso',
    createdAt: new Date('2023-10-15T09:00:00'),
    treesPlanted: 100,
  },
  {
    id: '2',
    date: new Date('2023-11-22T14:00:00'),
    title: 'Workshop pengelolaan sampah organik untuk warga RW 05. Dihadiri oleh 35 warga.',
    location: 'Balai Warga RW 05',
    peopleInvolved: 'Warga RW 05 (35 orang)',
    motivatorName: 'Siti Aminah',
    createdAt: new Date('2023-11-22T14:00:00'),
    treesPlanted: 0,
  },
];

const initialGoals: Goal[] = [
  {
    id: '1',
    kordinator: 'Rina',
    tugas: 'Koordinasi acara penanaman pohon',
    namaKegiatan: 'Tanam 500 Pohon Kuartal Ini',
    deadline: new Date(new Date().getFullYear(), Math.floor(new Date().getMonth() / 3) * 3 + 3, 0),
  },
  {
    id: '2',
    kordinator: 'Joko',
    tugas: 'Lakukan sosialisasi ke warga',
    namaKegiatan: 'Jangkau 200 Anggota Komunitas',
    deadline: new Date(new Date().getFullYear(), 11, 31)
  }
];

const initialWastePrices: WastePrice[] = [
    { id: '1', code: 'BOT-PLA', name: 'Botol Plastik', price: 2500 },
    { id: '2', code: 'KRD', name: 'Kardus', price: 1500 },
    { id: '3', code: 'KOR', name: 'Koran Bekas', price: 1200 },
];


export default function Home() {
  const [activities, setActivities] = useState<Activity[]>([]);
  const [goals, setGoals] = useState<Goal[]>([]);
  const [wastePrices, setWastePrices] = useState<WastePrice[]>([]);
  const [isMounted, setIsMounted] = useState(false);

  useEffect(() => {
    setIsMounted(true);
    try {
      const storedActivities = localStorage.getItem('motivator-activities');
      if (storedActivities) {
        const parsedActivities = JSON.parse(storedActivities).map((act: any) => ({
          ...act,
          date: new Date(act.date),
          createdAt: new Date(act.createdAt),
        }));
        setActivities(parsedActivities);
      } else {
        setActivities(initialActivities);
      }

      const storedGoals = localStorage.getItem('motivator-goals');
      if (storedGoals) {
        const parsedGoals = JSON.parse(storedGoals).map((goal: any) => ({
          ...goal,
          deadline: new Date(goal.deadline),
        }));
        setGoals(parsedGoals);
      } else {
        setGoals(initialGoals);
      }
      
      const storedWastePrices = localStorage.getItem('motivator-waste-prices');
      if (storedWastePrices) {
        setWastePrices(JSON.parse(storedWastePrices));
      } else {
        setWastePrices(initialWastePrices);
      }

    } catch (error) {
        console.error("Failed to parse from localStorage", error);
        setActivities(initialActivities);
        setGoals(initialGoals);
        setWastePrices(initialWastePrices);
    }
  }, []);

  useEffect(() => {
    if (isMounted) {
      localStorage.setItem('motivator-activities', JSON.stringify(activities));
    }
  }, [activities, isMounted]);

  useEffect(() => {
    if (isMounted) {
      localStorage.setItem('motivator-goals', JSON.stringify(goals));
    }
  }, [goals, isMounted]);
  
  useEffect(() => {
    if (isMounted) {
      localStorage.setItem('motivator-waste-prices', JSON.stringify(wastePrices));
    }
  }, [wastePrices, isMounted]);


  const handleAddActivity = (activity: Omit<Activity, 'id' | 'createdAt'>) => {
    setActivities(prev => [...prev, { ...activity, id: crypto.randomUUID(), createdAt: new Date() }]);
  };

  const handleUpdateActivity = (updatedActivity: Activity) => {
    setActivities(prev => prev.map(a => a.id === updatedActivity.id ? updatedActivity : a));
  };

  const handleDeleteActivity = (id: string) => {
    setActivities(prev => prev.filter(a => a.id !== id));
  };

  const handleAddGoal = (goal: Omit<Goal, 'id'>) => {
    setGoals(prev => [...prev, { ...goal, id: crypto.randomUUID() }]);
  };
  
  const handleUpdateGoal = (updatedGoal: Goal) => {
    setGoals(prev => prev.map(g => g.id === updatedGoal.id ? updatedGoal : g));
  };

  const handleDeleteGoal = (id: string) => {
    setGoals(prev => prev.filter(g => g.id !== id));
  };
  
  const handleAddWastePrice = (item: Omit<WastePrice, 'id'>) => {
    setWastePrices(prev => [...prev, { ...item, id: crypto.randomUUID() }]);
  };

  const handleUpdateWastePrice = (updatedItem: WastePrice) => {
    setWastePrices(prev => prev.map(item => item.id === updatedItem.id ? updatedItem : item));
  };

  const handleDeleteWastePrice = (id: string) => {
    setWastePrices(prev => prev.filter(item => item.id !== id));
  };
  
  const getPeopleCount = (peopleInvolved: string) => {
    if (!peopleInvolved) return 0;
    const names = peopleInvolved.split(',').map(name => name.trim()).filter(Boolean);
    return names.length;
  };

  const kpis = useMemo<Kpi>(() => {
    return {
      totalTrees: activities.reduce((sum, act) => sum + act.treesPlanted, 0),
      totalPeople: activities.reduce((sum, act) => sum + getPeopleCount(act.peopleInvolved), 0),
      totalActivities: activities.length,
      awarenessEvents: activities.filter(act => act.title.toLowerCase().includes('workshop') || act.title.toLowerCase().includes('sosialisasi')).length,
      totalWaste: 0, // activities.reduce((sum, act) => sum + act.wasteCollected, 0),
    };
  }, [activities]);

 const chartData = useMemo<ChartData[]>(() => {
    const dataByMonth: { [key: string]: { trees: number, people: number } } = {};
    activities.forEach(act => {
      const month = act.date.toLocaleString('default', { month: 'short' });
      if (!dataByMonth[month]) {
        dataByMonth[month] = { trees: 0, people: 0 };
      }
      dataByMonth[month].trees += act.treesPlanted;
      dataByMonth[month].people += getPeopleCount(act.peopleInvolved);
    });

    return Object.keys(dataByMonth).map(month => ({
      month,
      PohonDitanam: dataByMonth[month].trees,
      OrangTerlibat: dataByMonth[month].people,
    })).slice(-6); // show last 6 months
  }, [activities]);
  
  if (!isMounted) {
    return null; // or a loading spinner
  }

  return (
    <div className="flex flex-col min-h-screen bg-background text-foreground">
      <header className="sticky top-0 z-40 w-full border-b bg-card">
        <div className="container flex items-center h-16 max-w-7xl">
          <Leaf className="w-8 h-8 mr-2 text-primary" />
          <h1 className="text-2xl font-bold tracking-tight font-headline">
            MotivaTrack
          </h1>
        </div>
      </header>
      <main className="flex-1 container max-w-7xl mx-auto p-4 md:p-8">
        <Tabs defaultValue="dashboard" className="w-full">
          <TabsList className="grid w-full grid-cols-2 mb-6 sm:w-auto sm:grid-cols-4">
            <TabsTrigger value="dashboard"><LayoutDashboard className="mr-2" />Dashboard</TabsTrigger>
            <TabsTrigger value="log"><ClipboardList className="mr-2" />Activity Log</TabsTrigger>
            <TabsTrigger value="goals"><Target className="mr-2" />Tugas</TabsTrigger>
            <TabsTrigger value="waste-price"><WasteIcon className="mr-2" />Harga Sampah</TabsTrigger>
          </TabsList>

          <TabsContent value="dashboard">
            <DashboardTab kpis={kpis} goals={goals} chartData={chartData} />
          </TabsContent>
          <TabsContent value="log">
            <ActivityLogTab 
              activities={activities} 
              goals={goals}
              onAddActivity={handleAddActivity} 
              onUpdateActivity={handleUpdateActivity}
              onDeleteActivity={handleDeleteActivity} 
            />
          </TabsContent>
          <TabsContent value="goals">
            <GoalsTab 
              goals={goals} 
              onAddGoal={handleAddGoal}
              onUpdateGoal={handleUpdateGoal}
              onDeleteGoal={handleDeleteGoal}
            />
          </TabsContent>
          <TabsContent value="waste-price">
            <WastePriceTab 
              wastePrices={wastePrices}
              onAddWastePrice={handleAddWastePrice}
              onUpdateWastePrice={handleUpdateWastePrice}
              onDeleteWastePrice={handleDeleteWastePrice}
            />
          </TabsContent>

        </Tabs>
      </main>
    </div>
  );
}
