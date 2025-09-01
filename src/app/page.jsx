
"use client";

import { useState, useMemo, useEffect } from 'react';
import { useRouter } from 'next/navigation';
import { format, differenceInDays } from 'date-fns';
import { id } from 'date-fns/locale';
import jsPDF from 'jspdf';
import 'jspdf-autotable';
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { LayoutDashboard, ClipboardList, Target, Trash2 as WasteIcon, LogOut, UserCheck, User as UserProfileIcon, FileDown, Loader2, Scale, Users as UsersIcon, Award } from "lucide-react";
import DashboardTab from '@/components/DashboardTab';
import ActivityLogTab from '@/components/ActivityLogTab';
import GoalsTab from '@/components/GoalsTab';
import WastePriceTab from '@/components/WastePriceTab';
import WeighingTab from '@/components/WeighingTab';
import { Button } from '@/components/ui/button';
import { useToast } from '@/hooks/use-toast';
import { cn } from '@/lib/utils';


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
    isRead: false,
  },
  {
    id: '2',
    kordinator: 'Joko',
    tugas: 'Lakukan sosialisasi ke warga',
    namaKegiatan: 'Jangkau 200 Anggota Komunitas',
    deadline: new Date(new Date().getFullYear(), 11, 31),
    isRead: true,
  }
];

const initialWastePrices = [
    { id: '1', code: '10-1', name: 'Gelas Bening Bersih (potong leher)', category: 'Plastik', priceBSI: 2700, priceBSU: 2400, priceNasabah: 2200 },
    { id: '2', code: '10-2', name: 'Gelas Warna / Bening Sablon', category: 'Plastik', priceBSI: 1200, priceBSU: 1000, priceNasabah: 800 },
    { id: '3', code: '10-3', name: 'Bibir Potongan Gelas', category: 'Plastik', priceBSI: 500, priceBSU: 300, priceNasabah: 200 },
    { id: '4', code: '20-1', name: 'Botol Bening Bersih', category: 'Plastik', priceBSI: 4000, priceBSU: 3800, priceNasabah: 3500 },
    { id: '5', code: '20-2', name: 'Botol Bening Biru Bersih', category: 'Plastik', priceBSI: 3500, priceBSU: 3300, priceNasabah: 3000 },
    { id: '6', code: '20-3', name: 'Botol Warna', category: 'Plastik', priceBSI: 1700, priceBSU: 1500, priceNasabah: 1200 },
    { id: '7', code: '20-4', name: 'Botol Putih Tembok (Lepas Label)', category: 'Plastik', priceBSI: 700, priceBSU: 500, priceNasabah: 300 },
    { id: '8', code: '20-5', name: 'Botol Kotor (Masih ada Label dan Tutup Botol)', category: 'Plastik', priceBSI: 1500, priceBSU: 1200, priceNasabah: 1000 },
    { id: '9', code: '30-1', name: 'Tutup Botol Campur', category: 'Plastik', priceBSI: 1900, priceBSU: 1600, priceNasabah: 1300 },
    { id: '10', code: '30-2', name: 'Tutup Galon Warna Campur', category: 'Plastik', priceBSI: 2500, priceBSU: 2000, priceNasabah: 1500 },
    { id: '11', code: '30-3', name: 'Botol Kecap', category: 'Plastik', priceBSI: 1000, priceBSU: 700, priceNasabah: 500 },
    { id: '12', code: '30-4', name: 'KW2 Toples', category: 'Plastik', priceBSI: 1800, priceBSU: 1300, priceNasabah: 700 },
    { id: '13', code: '30-5', name: 'Plastik Daun Campur Kantongan Kresek', category: 'Plastik', priceBSI: 700, priceBSU: 500, priceNasabah: 300 },
    { id: '14', code: '50-01', name: 'Ember Cat', category: 'Plastik', priceBSI: 1500, priceBSU: 1200, priceNasabah: 1000 },
    { id: '15', code: '50-02', name: 'Jerigen/Botol Shampo/Sabun/dll', category: 'Plastik', priceBSI: 2000, priceBSU: 1600, priceNasabah: 1300 },
    { id: '16', code: '50-03', name: 'Blow Oli Putih Tembok (Lepas Cincin)', category: 'Plastik', priceBSI: 3000, priceBSU: 2500, priceNasabah: 2000 },
    { id: '17', code: '50-04', name: 'Blow Oli Mesran (Pisah Warna)', category: 'Plastik', priceBSI: 2500, priceBSU: 2000, priceNasabah: 1700 },
    { id: '18', code: 'LG-01', name: 'Kaleng (Kurma, Beruang, Kental Manis)', category: 'Logam', priceBSI: 700, priceBSU: 500, priceNasabah: 200 },
    { id: '19', code: 'LG-02', name: 'Alma Kaleng (Nescafe, Sprite)', category: 'Logam', priceBSI: 10000, priceBSU: 9500, priceNasabah: 8500 },
    { id: '20', code: 'LG-03', name: 'Alma Panci', category: 'Logam', priceBSI: 15000, priceBSU: 13000, priceNasabah: 10000 },
    { id: '21', code: 'KS-01', name: 'Kertas Warna', category: 'Kertas', priceBSI: 700, priceBSU: 400, priceNasabah: 300 },
    { id: '22', code: 'KS-02', name: 'Kertas HVS Jilid/Buku', category: 'Kertas', priceBSI: 1000, priceBSU: 800, priceNasabah: 600 },
    { id: '23', code: 'KS-03', name: 'Kertas HVS Lembar (No Lem)', category: 'Kertas', priceBSI: 1000, priceBSU: 800, priceNasabah: 600 },
    { id: '24', code: 'RT-01', name: 'Rak Telur', category: 'Kertas', priceBSI: 1000, priceBSU: 800, priceNasabah: 600 },
    { id: '25', code: 'KD-01', name: 'Kardus/Duplek', category: 'Kertas', priceBSI: 1000, priceBSU: 800, priceNasabah: 600 },
];

const initialWeighings = [];


export default function Home() {
  const router = useRouter();
  const { toast } = useToast();
  const [activities, setActivities] = useState([]);
  const [goals, setGoals] = useState([]);
  const [wastePrices, setWastePrices] = useState([]);
  const [weighings, setWeighings] = useState([]);
  const [isMounted, setIsMounted] = useState(false);
  const [currentUser, setCurrentUser] = useState(null);
  const [allUsers, setAllUsers] = useState([]);
  const [isDownloading, setIsDownloading] = useState(false);
  const [activeTab, setActiveTab] = useState("dashboard");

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

      const storedWeighings = localStorage.getItem('motivator-weighings');
      if (storedWeighings) {
        const parsedWeighings = JSON.parse(storedWeighings).map((w) => ({
          ...w,
          date: new Date(w.date),
        }));
        setWeighings(parsedWeighings);
      } else {
        setWeighings(initialWeighings);
      }


    } catch (error) {
        console.error("Failed to parse from localStorage", error);
        setActivities(initialActivities);
        setGoals(initialGoals);
        setWastePrices(initialWastePrices);
        setWeighings(initialWeighings);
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
  
  useEffect(() => {
    if (isMounted) {
      localStorage.setItem('motivator-weighings', JSON.stringify(weighings));
    }
  }, [weighings, isMounted]);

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
    setGoals(prev => [...prev, { ...goal, id: crypto.randomUUID(), isRead: false, kordinator: currentUser.username }]);
  };
  
  const handleUpdateGoal = (updatedGoal) => {
    setGoals(prev => prev.map(g => g.id === updatedGoal.id ? updatedGoal : g));
  };

  const handleMarkGoalAsRead = (goalId) => {
    setGoals(prev => prev.map(g => g.id === goalId ? { ...g, isRead: true } : g));
    toast({ title: 'Tugas telah ditandai sebagai dibaca.'});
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

  const handleAddWeighing = (weighing) => {
    setWeighings(prev => [...prev, { ...weighing, id: crypto.randomUUID(), date: new Date(), motivatorName: currentUser?.username || 'Unknown' }]);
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

  const handleDownloadPdf = async () => {
    if (activities.length === 0) {
      toast({
        variant: "destructive",
        title: "Tidak ada data",
        description: "Tidak ada aktivitas untuk diunduh.",
      });
      return;
    }
    setIsDownloading(true);

    try {
      const pdf = new jsPDF('p', 'mm', 'a4');
      const pageHeight = pdf.internal.pageSize.getHeight();
      const pageWidth = pdf.internal.pageSize.getWidth();
      const margin = 15;
      const contentWidth = pageWidth - margin * 2;
      let yPos = margin;

      const addHeader = () => {
        pdf.setFontSize(18);
        pdf.setFont('helvetica', 'bold');
        pdf.text('Laporan Aktivitas Motivator Lingkungan', pageWidth / 2, yPos, { align: 'center' });
        yPos += 10;
        
        pdf.setFontSize(10);
        pdf.setFont('helvetica', 'normal');
        pdf.text(`Tanggal Laporan: ${format(new Date(), 'd MMMM yyyy', { locale: id })}`, pageWidth / 2, yPos, { align: 'center' });
        yPos += 10;
        
        pdf.setLineWidth(0.5);
        pdf.line(margin, yPos, pageWidth - margin, yPos);
        yPos += 10;
      };

      const checkAndAddPage = (requiredHeight) => {
        if (yPos + requiredHeight > pageHeight - margin) {
            pdf.addPage();
            yPos = margin;
            // Optionally re-add header on new page
            // addHeader(); 
        }
      }

      addHeader();

      for (const activity of activities.sort((a,b) => b.createdAt.getTime() - a.createdAt.getTime())) {
          checkAndAddPage(40); // Estimate minimum height for text

          pdf.setFontSize(12);
          pdf.setFont('helvetica', 'bold');
          const splitTitle = pdf.splitTextToSize(activity.title, contentWidth);
          pdf.text(splitTitle, margin, yPos);
          yPos += splitTitle.length * 5 + 3;


          pdf.setFontSize(10);
          pdf.setFont('helvetica', 'normal');
          
          if(activity.description) {
            const splitDescription = pdf.splitTextToSize(activity.description, contentWidth);
            checkAndAddPage(splitDescription.length * 5);
            pdf.text(splitDescription, margin, yPos);
            yPos += splitDescription.length * 5 + 3;
          }

          const details = [
              `Tanggal: ${format(activity.date, 'd MMM yyyy, HH:mm', { locale: id })}`,
              `Motivator: ${activity.motivatorName}`,
              `Lokasi: ${activity.location}`,
              `Orang Terlibat: ${activity.peopleInvolved || '-'}`
          ];

          details.forEach(detail => {
              checkAndAddPage(5);
              pdf.text(detail, margin, yPos);
              yPos += 5;
          });
          yPos += 5;

          if (activity.photoUrls && activity.photoUrls.length > 0) {
              const numCols = 2;
              const colWidth = (contentWidth - (numCols - 1) * 5) / numCols;
              let currentX = margin;
              let maxHeightInRow = 0;

              for (let i = 0; i < activity.photoUrls.length; i++) {
                const photoUrl = activity.photoUrls[i];
                try {
                    const img = new window.Image();
                    img.src = photoUrl;
                    await new Promise(resolve => img.onload = resolve);
                    
                    const imgHeight = (img.height * colWidth) / img.width;
                    
                    if(i > 0 && i % numCols === 0) { // New row
                       yPos += maxHeightInRow + 5;
                       checkAndAddPage(imgHeight + 5);
                       currentX = margin;
                       maxHeightInRow = 0;
                    } else if (i === 0) { // First image in the set
                       checkAndAddPage(imgHeight + 5);
                    }
                    
                    pdf.addImage(photoUrl, 'JPEG', currentX, yPos, colWidth, imgHeight);
                    currentX += colWidth + 5;
                    maxHeightInRow = Math.max(maxHeightInRow, imgHeight);

                } catch (e) {
                    console.error("Error loading image for PDF", e);
                    checkAndAddPage(10);
                    pdf.text('Gagal memuat gambar.', currentX, yPos);
                    currentX += colWidth + 5;
                }
              }
              yPos += maxHeightInRow + 5;
          }
          
          yPos += 5;
          checkAndAddPage(10);
          pdf.setLineWidth(0.2);
          pdf.line(margin, yPos, contentWidth + margin, yPos);
          yPos += 10;
      }

      pdf.save(`laporan-aktivitas-${format(new Date(), 'yyyy-MM-dd')}.pdf`);
    } catch (error) {
      console.error("Failed to generate PDF", error);
      toast({
        variant: "destructive",
        title: "Gagal Membuat PDF",
        description: "Terjadi kesalahan saat membuat file PDF.",
      });
    } finally {
      setIsDownloading(false);
    }
  };

  const isAdmin = currentUser?.role === 'admin';
  const isManager = currentUser?.role === 'manager';
  const isMotivator = currentUser?.role === 'motivator';

  const kpis = useMemo(() => {
    if (!currentUser) return {};
    const totalMotivators = allUsers.filter(u => u.role === 'motivator' || u.role === 'manager').length;
    
    // Admin and Manager see all activities, Motivator sees only their own.
    const activitiesForKpi = (isAdmin || isManager) ? activities : activities.filter(act => act.motivatorName === currentUser.username);
    const weighingsForKpi = (isAdmin || isManager) ? weighings : weighings.filter(w => w.motivatorName === currentUser.username);
    
    const motivatorActivities = activities.filter(act => act.motivatorName === currentUser.username);

    return {
      totalPeople: activities.reduce((sum, act) => sum + getPeopleCount(act.peopleInvolved), 0),
      totalActivities: activitiesForKpi.length,
      totalMotivators: totalMotivators,
      totalAllActivities: activities.length,
      totalWeighings: weighingsForKpi.length,
      totalPoints: motivatorActivities.length,
    };
  }, [activities, allUsers, currentUser, weighings, isAdmin, isManager]);

  const motivatorRanking = useMemo(() => {
    if (isAdmin || isManager) {
      const activitiesByMotivator = activities.reduce((acc, activity) => {
        const name = activity.motivatorName;
        if (!acc[name]) {
          acc[name] = 0;
        }
        acc[name]++;
        return acc;
      }, {});

      return Object.entries(activitiesByMotivator)
        .map(([name, count]) => ({
          name,
          activityCount: count,
          points: count, // 1 activity = 1 point
        }))
        .sort((a, b) => b.points - a.points);
    }
    return [];
  }, [activities, isAdmin, isManager]);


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
  
  const filteredActivities = (isAdmin || isManager) ? activities : activities.filter(act => act.motivatorName === currentUser.username);
  
  const goalsForMotivator = isMotivator
    ? goals.filter(goal => {
        // Hide goals that are more than 6 days past their deadline
        return differenceInDays(new Date(), goal.deadline) <= 6;
      })
    : goals;


  const getTabListClassName = () => {
    let baseClass = "grid w-full mb-6 sm:w-auto ";
    if (isAdmin) return baseClass + "grid-cols-2 lg:grid-cols-4";
    if (isManager) return baseClass + "grid-cols-2 lg:grid-cols-3";
    if (isMotivator) return baseClass + "grid-cols-2 lg:grid-cols-4";
    return baseClass;
  }

  const navItems = [
    { value: 'dashboard', label: 'Dashboard', icon: LayoutDashboard, roles: ['admin', 'manager', 'motivator'] },
    { value: 'log', label: 'Aktivitas', icon: ClipboardList, roles: ['admin', 'motivator'] },
    { value: 'goals', label: 'Tugas', icon: Target, roles: ['admin', 'manager'] },
    { value: 'weighing', label: 'Penimbangan', icon: Scale, roles: ['motivator'] },
    { value: 'waste-price', label: 'Harga', icon: WasteIcon, roles: ['admin', 'manager', 'motivator'] },
  ].filter(item => item.roles.includes(currentUser?.role));


  return (
    <div className="flex flex-col min-h-screen bg-background text-foreground">
      <header className="sticky top-0 z-40 w-full border-b bg-card">
        <div className="container flex items-center justify-between h-16 max-w-7xl">
          <h1 className="text-xl sm:text-2xl font-bold text-primary font-headline tracking-tight">PROGRAM MALEO</h1>
          <div className="flex items-center gap-2">
            <span className="hidden sm:inline text-sm text-muted-foreground">Halo, {currentUser.username}</span>
            <Button variant="outline" size="sm" onClick={() => router.push('/profile')}>
                <UserProfileIcon className="mr-0 sm:mr-2 h-4 w-4" />
                <span className="hidden sm:inline">Profil</span>
            </Button>
            {isAdmin && (
               <>
                <Button variant="outline" size="sm" onClick={() => router.push('/admin/management')}>
                    <UsersIcon className="mr-0 sm:mr-2 h-4 w-4" />
                    <span className="hidden sm:inline">Pengurus</span>
                </Button>
                <Button variant="outline" size="sm" onClick={() => router.push('/admin/approve')}>
                    <UserCheck className="mr-0 sm:mr-2 h-4 w-4" />
                    <span className="hidden sm:inline">Persetujuan</span>
                </Button>
               </>
            )}
             {isMotivator && (
                <Button variant="outline" size="sm" onClick={() => router.push('/motivator/customers')}>
                    <UsersIcon className="mr-0 sm:mr-2 h-4 w-4" />
                    <span className="hidden sm:inline">Kelola Nasabah</span>
                </Button>
            )}
            <Button variant="ghost" size="sm" onClick={handleLogout}>
                <LogOut className="mr-0 sm:mr-2 h-4 w-4" /> 
                <span className="hidden sm:inline">Keluar</span>
            </Button>
          </div>
        </div>
      </header>
      <main className="flex-1 container max-w-7xl mx-auto p-4 md:p-8 pb-20 md:pb-8">
        <Tabs value={activeTab} onValueChange={setActiveTab} className="w-full">
           <TabsList className={cn("hidden md:grid", getTabListClassName())}>
              {navItems.map(item => (
                <TabsTrigger key={item.value} value={item.value}>
                  <item.icon className="mr-2 h-4 w-4" />{item.label}
                </TabsTrigger>
              ))}
          </TabsList>

          <TabsContent value="dashboard">
            <DashboardTab 
                kpis={kpis} 
                goals={goalsForMotivator} 
                chartData={chartData} 
                currentUser={currentUser}
                activities={activities}
                weighings={weighings}
                motivatorRanking={motivatorRanking}
                onDownloadPdf={handleDownloadPdf}
                isDownloading={isDownloading}
                onMarkGoalAsRead={handleMarkGoalAsRead}
            />
          </TabsContent>
          {(isMotivator || isAdmin) && (
            <TabsContent value="log">
              <ActivityLogTab 
                activities={filteredActivities}
                onAddActivity={handleAddActivity} 
                onUpdateActivity={handleUpdateActivity}
                onDeleteActivity={handleDeleteActivity}
                currentUser={currentUser}
              />
            </TabsContent>
          )}
           {isMotivator && (
            <TabsContent value="weighing">
                <WeighingTab
                  weighings={weighings.filter(w => w.motivatorName === currentUser.username)}
                  wastePrices={wastePrices}
                  onAddWeighing={handleAddWeighing}
                />
            </TabsContent>
           )}
          {(isManager || isAdmin) && (
            <TabsContent value="goals">
                <GoalsTab 
                  goals={goals} 
                  onAddGoal={handleAddGoal}
                  onUpdateGoal={handleUpdateGoal}
                  onDeleteGoal={handleDeleteGoal}
                  currentUser={currentUser}
                />
            </TabsContent>
          )}
          <TabsContent value="waste-price">
                <WastePriceTab 
                  wastePrices={wastePrices}
                  onAddWastePrice={handleAddWastePrice}
                  onUpdateWastePrice={handleUpdateWastePrice}
                  onDeleteWastePrice={handleDeleteWastePrice}
                  currentUser={currentUser}
                />
          </TabsContent>

        </Tabs>
      </main>

       {/* Mobile Bottom Navigation */}
      <div className="md:hidden fixed bottom-0 left-0 right-0 z-50 bg-card border-t border-border shadow-t">
        <div className="flex h-16 w-full justify-around">
           {navItems.map(item => (
            <button
              key={item.value}
              onClick={() => setActiveTab(item.value)}
              className={cn(
                "inline-flex flex-col items-center justify-center px-2 text-center text-xs font-medium gap-1 flex-1",
                activeTab === item.value ? "text-primary" : "text-muted-foreground hover:text-primary"
              )}
            >
              <item.icon className="h-5 w-5" />
              <span>{item.label}</span>
            </button>
          ))}
        </div>
      </div>

       <footer className="hidden md:block w-full border-t bg-card mt-auto">
        <div className="container flex items-center justify-center h-12 max-w-7xl">
          <p className="text-sm text-muted-foreground">
            created by @maleo2025
          </p>
        </div>
      </footer>
    </div>
  );
}

    