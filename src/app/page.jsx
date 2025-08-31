
"use client";

import { useState, useMemo, useEffect } from 'react';
import { useRouter } from 'next/navigation';
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { LayoutDashboard, ClipboardList, Target, Trash2 as WasteIcon, LogOut, UserCheck, User as UserProfileIcon } from "lucide-react";
import DashboardTab from '@/components/DashboardTab';
import ActivityLogTab from '@/components/ActivityLogTab';
import GoalsTab from '@/components/GoalsTab';
import WastePriceTab from '@/components/WastePriceTab';
import { Button } from '@/components/ui/button';

const initialActivities = [
  {
    id: '1',
    date: new Date('2023-10-15T09:00:00'),
    title: 'Menyelenggarakan acara penanaman 100 pohon di Taman Kota bersama komunitas lokal dan 50 sukarelawan.',
    description: 'Kegiatan ini merupakan bagian dari program "Hijau Kotaku" yang bertujuan untuk meningkatkan area hijau di perkotaan.',
    location: 'Taman Kota',
    peopleInvolved: 'Ahmad, Budi, Chandra, 50 sukarelawan lainnya',
    motivatorName: 'Budi Santoso',
    createdAt: new Date('2023-10-15T09:00:00'),
    photoUrls: [],
  },
  {
    id: '2',
    date: new Date('2023-11-22T14:00:00'),
    title: 'Workshop pengelolaan sampah organik untuk warga RW 05. Dihadiri oleh 35 warga.',
    description: 'Workshop mencakup cara membuat kompos dari sampah rumah tangga dan manfaatnya untuk kebun warga.',
    location: 'Balai Warga RW 05',
    peopleInvolved: 'Warga RW 05 (35 orang)',
    motivatorName: 'Siti Aminah',
    createdAt: new Date('2023-11-22T14:00:00'),
    photoUrls: [],
  },
];

const initialGoals = [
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

const initialWastePrices = [
    { id: '1', code: 'BOT-PLA', name: 'Botol Plastik', price: 2500 },
    { id: '2', code: 'KRD', name: 'Kardus', price: 1500 },
    { id: '3', code: 'KOR', name: 'Koran Bekas', price: 1200 },
];


export default function Home() {
  const router = useRouter();
  const [activities, setActivities] = useState([]);
  const [goals, setGoals] = useState([]);
  const [wastePrices, setWastePrices] = useState([]);
  const [isMounted, setIsMounted] = useState(false);
  const [currentUser, setCurrentUser] = useState(null);
  const [allUsers, setAllUsers] = useState([]);

  useEffect(() => {
    setIsMounted(true);
    try {
      const user = localStorage.getItem('currentUser');
      if (!user) {
        router.push('/login');
      } else {
        setCurrentUser(JSON.parse(user));
      }
      
      const users = JSON.parse(localStorage.getItem('motivator-users') || '[]');
      setAllUsers(users);

      const storedActivities = localStorage.getItem('motivator-activities');
      if (storedActivities) {
        const parsedActivities = JSON.parse(storedActivities).map((act) => ({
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
        const parsedGoals = JSON.parse(storedGoals).map((goal) => ({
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
  }, [router]);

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

  const handleLogout = () => {
    localStorage.removeItem('currentUser');
    router.push('/login');
  };

  const handleAddActivity = (activity) => {
    setActivities(prev => [...prev, { ...activity, id: crypto.randomUUID(), createdAt: new Date(), motivatorName: currentUser?.username || 'Unknown' }]);
  };

  const handleUpdateActivity = (updatedActivity) => {
    setActivities(prev => prev.map(a => a.id === updatedActivity.id ? updatedActivity : a));
  };

  const handleDeleteActivity = (id) => {
    setActivities(prev => prev.filter(a => a.id !== id));
  };

  const handleAddGoal = (goal) => {
    setGoals(prev => [...prev, { ...goal, id: crypto.randomUUID() }]);
  };
  
  const handleUpdateGoal = (updatedGoal) => {
    setGoals(prev => prev.map(g => g.id === updatedGoal.id ? updatedGoal : g));
  };

  const handleDeleteGoal = (id) => {
    setGoals(prev => prev.filter(g => g.id !== id));
  };
  
  const handleAddWastePrice = (item) => {
    setWastePrices(prev => [...prev, { ...item, id: crypto.randomUUID() }]);
  };

  const handleUpdateWastePrice = (updatedItem) => {
    setWastePrices(prev => prev.map(item => item.id === updatedItem.id ? updatedItem : item));
  };

  const handleDeleteWastePrice = (id) => {
    setWastePrices(prev => prev.filter(item => item.id !== id));
  };
  
  const getPeopleCount = (peopleInvolved) => {
    if (!peopleInvolved) return 0;
    const names = peopleInvolved.split(',').map(name => name.trim()).filter(Boolean);
    const hasNumber = names.find(name => /\d/.test(name));
    if (hasNumber) {
        const total = names.reduce((acc, curr) => {
            const numMatch = curr.match(/\d+/);
            if (numMatch) {
                return acc + parseInt(numMatch[0], 10);
            }
            return acc + 1;
        }, 0);
        return total;
    }
    return names.length;
  };

  const kpis = useMemo(() => {
    const totalMotivators = allUsers.filter(u => u.role === 'motivator').length;
    const activitiesForUser = currentUser?.role === 'admin' ? activities : activities.filter(act => act.motivatorName === currentUser.username);
    return {
      totalPeople: activities.reduce((sum, act) => sum + getPeopleCount(act.peopleInvolved), 0),
      totalActivities: activitiesForUser.length,
      totalMotivators: totalMotivators,
      totalAllActivities: activities.length,
    };
  }, [activities, allUsers, currentUser]);

 const chartData = useMemo(() => {
    const dataByMonth = {};
    activities.forEach(act => {
      const month = act.date.toLocaleString('default', { month: 'short' });
      if (!dataByMonth[month]) {
        dataByMonth[month] = { people: 0 };
      }
      dataByMonth[month].people += getPeopleCount(act.peopleInvolved);
    });

    return Object.keys(dataByMonth).map(month => ({
      month,
      OrangTerlibat: dataByMonth[month].people,
    })).slice(-6); // show last 6 months
  }, [activities]);
  
  if (!isMounted || !currentUser) {
    return null; // or a loading spinner
  }
  
  const isAdmin = currentUser?.role === 'admin';
  const filteredActivities = isAdmin ? activities : activities.filter(act => act.motivatorName === currentUser.username);


  return (
    <div className="flex flex-col min-h-screen bg-background text-foreground">
      <header className="sticky top-0 z-40 w-full border-b bg-card">
        <div className="container flex items-center justify-between h-16 max-w-7xl">
          <h1 className="text-2xl font-bold text-primary font-headline tracking-tight">Laporan Motivator</h1>
          <div className="flex items-center gap-2">
            <span className="text-sm text-muted-foreground">Halo, {currentUser.username}</span>
            <Button variant="outline" size="sm" onClick={() => router.push('/profile')}>
                <UserProfileIcon className="mr-2 h-4 w-4" />Profil
            </Button>
            {isAdmin && (
                <Button variant="outline" size="sm" onClick={() => router.push('/admin/approve')}>
                    <UserCheck className="mr-2 h-4 w-4" />Persetujuan
                </Button>
            )}
            <Button variant="ghost" size="sm" onClick={handleLogout}>
                <LogOut className="mr-2 h-4 w-4" /> Keluar
            </Button>
          </div>
        </div>
      </header>
      <main className="flex-1 container max-w-7xl mx-auto p-4 md:p-8">
        <Tabs defaultValue="dashboard" className="w-full">
          <TabsList className={`grid w-full mb-6 sm:w-auto ${isAdmin ? 'grid-cols-4' : 'grid-cols-2'}`}>
            <TabsTrigger value="dashboard"><LayoutDashboard className="mr-2" />Dashboard</TabsTrigger>
            <TabsTrigger value="log"><ClipboardList className="mr-2" />Aktivitas</TabsTrigger>
            {isAdmin && (
              <>
                <TabsTrigger value="goals"><Target className="mr-2" />Tugas</TabsTrigger>
                <TabsTrigger value="waste-price"><WasteIcon className="mr-2" />Harga Sampah</TabsTrigger>
              </>
            )}
          </TabsList>

          <TabsContent value="dashboard">
            <DashboardTab kpis={kpis} goals={goals} chartData={chartData} isAdmin={isAdmin} activities={activities} />
          </TabsContent>
          <TabsContent value="log">
            <ActivityLogTab 
              activities={filteredActivities}
              onAddActivity={handleAddActivity} 
              onUpdateActivity={handleUpdateActivity}
              onDeleteActivity={handleDeleteActivity}
              currentUser={currentUser}
            />
          </TabsContent>
          {isAdmin && (
            <>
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
            </>
          )}

        </Tabs>
      </main>
    </div>
  );
}

    