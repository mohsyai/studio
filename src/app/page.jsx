
"use client";

import { useState, useMemo, useEffect } from 'react';
import { useRouter } from 'next/navigation';
import { format, differenceInDays } from 'date-fns';
import { id } from 'date-fns/locale';
import jsPDF from 'jspdf';
import 'jspdf-autotable';
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { LayoutDashboard, ClipboardList, Target, LogOut, UserCheck, User as UserProfileIcon, FileDown, Loader2, Scale, Users as UsersIcon, Award } from "lucide-react";
import DashboardTab from '@/components/DashboardTab';
import ActivityLogTab from '@/components/ActivityLogTab';
import GoalsTab from '@/components/GoalsTab';
import WeighingTab from '@/components/WeighingTab';
import { Button } from '@/components/ui/button';
import { useToast } from '@/hooks/use-toast';
import { cn } from '@/lib/utils';
import { auth, db } from '@/lib/firebase/config';
import { onAuthStateChanged, signOut } from 'firebase/auth';
import { collection, onSnapshot, addDoc, updateDoc, deleteDoc, doc, getDocs, query, where, serverTimestamp } from 'firebase/firestore';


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
    const unsubscribe = onAuthStateChanged(auth, async (user) => {
      if (user) {
        const userDocRef = doc(db, 'users', user.uid);
        const unsubscribeUser = onSnapshot(userDocRef, (docSnap) => {
          if (docSnap.exists()) {
            const userData = { id: docSnap.id, ...docSnap.data() };
            if (!userData.approved && userData.role !== 'admin') {
                toast({ variant: 'destructive', title: 'Akun Belum Disetujui', description: 'Silakan hubungi admin.'});
                signOut(auth);
            } else {
                setCurrentUser(userData);
            }
          } else {
            // User signed in but no user document, redirect to login
            router.push('/login');
          }
          setIsMounted(true);
        });
        return () => unsubscribeUser();
      } else {
        // User is signed out
        setCurrentUser(null);
        router.push('/login');
        setIsMounted(true);
      }
    });

    return () => unsubscribe();
  }, [router, toast]);


  // Fetch all users for Admin/Manager KPIs
  useEffect(() => {
    if (currentUser && (currentUser.role === 'admin' || currentUser.role === 'manager')) {
      const usersCollectionRef = collection(db, 'users');
      const unsubscribe = onSnapshot(usersCollectionRef, (snapshot) => {
        const usersList = snapshot.docs.map(doc => ({ id: doc.id, ...doc.data() }));
        setAllUsers(usersList);
      });
      return () => unsubscribe();
    }
  }, [currentUser]);


  // Fetch activities
  useEffect(() => {
    if (!currentUser) return;
    const activitiesCollectionRef = collection(db, 'activities');
    const q = (currentUser?.role === 'admin' || currentUser?.role === 'manager') ? activitiesCollectionRef : query(activitiesCollectionRef, where("uid", "==", currentUser.id));
    const unsubscribe = onSnapshot(q, (snapshot) => {
      const activitiesList = snapshot.docs.map(doc => {
        const data = doc.data();
        return {
          id: doc.id,
          ...data,
          date: data.date.toDate(),
          createdAt: data.createdAt?.toDate() || new Date()
        };
      });
      setActivities(activitiesList);
    });
    return () => unsubscribe();
  }, [currentUser]);

  // Fetch goals
  useEffect(() => {
    const goalsCollectionRef = collection(db, 'goals');
    const unsubscribe = onSnapshot(goalsCollectionRef, (snapshot) => {
      const goalsList = snapshot.docs.map(doc => {
        const data = doc.data();
        return {
          id: doc.id,
          ...data,
          deadline: data.deadline.toDate(),
        };
      });
      setGoals(goalsList);
    });
    return () => unsubscribe();
  }, []);

  // Fetch weighings
  useEffect(() => {
    if (!currentUser) return;
    const weighingsCollectionRef = collection(db, 'weighings');
    const q = (currentUser?.role === 'admin' || currentUser?.role === 'manager') ? weighingsCollectionRef : query(weighingsCollectionRef, where("uid", "==", currentUser.id));
    const unsubscribe = onSnapshot(q, (snapshot) => {
      const weighingsList = snapshot.docs.map(doc => {
        const data = doc.data();
        return {
          id: doc.id,
          ...data,
          date: data.date.toDate(),
        };
      });
      setWeighings(weighingsList);
    });
    return () => unsubscribe();
  }, [currentUser]);

  // Fetch waste prices (assuming this is static or managed elsewhere, can be moved to firestore)
  useEffect(() => {
    const storedWastePrices = JSON.parse(localStorage.getItem('motivator-waste-prices') || 'null');
    const initialWastePrices = [
        { id: '1', code: '10-1', name: 'Gelas Bening Bersih (potong leher)', category: 'Plastik', priceBSI: 2700, priceBSU: 2400, priceNasabah: 2200 },
        { id: '2', code: '10-2', name: 'Gelas Warna / Bening Sablon', category: 'Plastik', priceBSI: 1200, priceBSU: 1000, priceNasabah: 800 },
        { id: '3', code: '10-3', name: 'Bibir Potongan Gelas', category: 'Plastik', priceBSI: 500, priceBSU: 300, priceNasabah: 200 },
    ];
    if (storedWastePrices) {
        setWastePrices(storedWastePrices);
    } else {
        setWastePrices(initialWastePrices);
        localStorage.setItem('motivator-waste-prices', JSON.stringify(initialWastePrices));
    }
  }, []);


  const handleLogout = () => {
    signOut(auth).then(() => {
        router.push('/login');
    }).catch((error) => {
        toast({variant: 'destructive', title: 'Gagal Keluar', description: error.message});
    });
  };

  const handleAddActivity = async (activity) => {
    if(!currentUser) return;
    try {
        await addDoc(collection(db, 'activities'), {
            ...activity,
            createdAt: serverTimestamp(),
        });
    } catch(error) {
        toast({variant: 'destructive', title: 'Gagal Menambah Aktivitas', description: error.message});
    }
  };

  const handleUpdateActivity = async (updatedActivity) => {
    try {
        const { id, ...activityData } = updatedActivity;
        const activityRef = doc(db, 'activities', id);
        await updateDoc(activityRef, activityData);
    } catch(error) {
        toast({variant: 'destructive', title: 'Gagal Memperbarui Aktivitas', description: error.message});
    }
  };

  const handleDeleteActivity = async (id) => {
    try {
        await deleteDoc(doc(db, 'activities', id));
    } catch(error) {
        toast({variant: 'destructive', title: 'Gagal Menghapus Aktivitas', description: error.message});
    }
  };

  const handleAddGoal = async (goal) => {
    try {
      await addDoc(collection(db, 'goals'), { ...goal, isRead: false });
    } catch(error) {
      toast({variant: 'destructive', title: 'Gagal Menambah Tugas', description: error.message});
    }
  };
  
  const handleUpdateGoal = async (updatedGoal) => {
    try {
        const { id, ...goalData } = updatedGoal;
        const goalRef = doc(db, 'goals', id);
        await updateDoc(goalRef, goalData);
    } catch(error) {
        toast({variant: 'destructive', title: 'Gagal Memperbarui Tugas', description: error.message});
    }
  };

  const handleMarkGoalAsRead = async (goalId) => {
    try {
        const goalRef = doc(db, 'goals', goalId);
        await updateDoc(goalRef, { isRead: true });
        toast({ title: 'Tugas telah ditandai sebagai dibaca.'});
    } catch(error) {
        toast({variant: 'destructive', title: 'Gagal Memperbarui Tugas', description: error.message});
    }
  };

  const handleDeleteGoal = async (id) => {
    try {
        await deleteDoc(doc(db, 'goals', id));
    } catch(error) {
        toast({variant: 'destructive', title: 'Gagal Menghapus Tugas', description: error.message});
    }
  };
  
  const handleAddWeighing = async (weighing) => {
     if(!currentUser) return;
     try {
        await addDoc(collection(db, 'weighings'), {
            ...weighing,
            date: new Date(),
        });
     } catch(error) {
        toast({variant: 'destructive', title: 'Gagal Mencatat Penimbangan', description: error.message});
     }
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
    const activitiesToDownload = (isAdmin || isManager) ? activities : activities.filter(act => act.motivatorName === currentUser.username);
    if (activitiesToDownload.length === 0) {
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
        }
      }

      addHeader();

      for (const activity of activitiesToDownload.sort((a,b) => b.createdAt.getTime() - a.createdAt.getTime())) {
          checkAndAddPage(40);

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
                    const response = await fetch(photoUrl);
                    if (!response.ok) throw new Error('Network response was not ok');
                    const blob = await response.blob();
                    const dataUrl = await new Promise((resolve, reject) => {
                      const reader = new FileReader();
                      reader.onloadend = () => resolve(reader.result);
                      reader.onerror = reject;
                      reader.readAsDataURL(blob);
                    });

                    const img = new window.Image();
                    img.src = dataUrl;
                    await new Promise(resolve => img.onload = resolve);
                    
                    const imgHeight = (img.height * colWidth) / img.width;
                    
                    if(i > 0 && i % numCols === 0) {
                       yPos += maxHeightInRow + 5;
                       checkAndAddPage(imgHeight + 5);
                       currentX = margin;
                       maxHeightInRow = 0;
                    } else if (i === 0) {
                       checkAndAddPage(imgHeight + 5);
                    }
                    
                    pdf.addImage(dataUrl, 'JPEG', currentX, yPos, colWidth, imgHeight);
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
    if (!currentUser || !allUsers.length) return {};
    const totalMotivators = allUsers.filter(u => u.role === 'motivator' || u.role === 'manager').length;
    
    const activitiesForKpi = (isAdmin || isManager) ? activities : activities.filter(act => act.uid === currentUser.id);
    const weighingsForKpi = (isAdmin || isManager) ? weighings : weighings.filter(w => w.uid === currentUser.id);
    
    const motivatorActivities = activities.filter(act => act.uid === currentUser.id);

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
    return (
        <div className="flex items-center justify-center min-h-screen">
            <Loader2 className="w-8 h-8 animate-spin text-primary" />
        </div>
    );
  }
  
  const activitiesForLog = (isAdmin || isManager) ? activities : activities.filter(act => act.uid === currentUser.id);
  
  const goalsForMotivator = isMotivator
    ? goals.filter(goal => {
        return differenceInDays(new Date(), goal.deadline) <= 6;
      })
    : goals;


  const navItems = [
    { value: 'dashboard', label: 'Dashboard', icon: LayoutDashboard, roles: ['admin', 'manager', 'motivator'] },
    { value: 'log', label: 'Aktivitas', icon: ClipboardList, roles: ['admin', 'manager', 'motivator'] },
    { value: 'goals', label: 'Tugas', icon: Target, roles: ['admin', 'manager'] },
    { value: 'weighing', label: 'Penimbangan', icon: Scale, roles: ['motivator'] },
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
      <main className="flex-1 container max-w-7xl mx-auto p-4 md:p-8">
        <Tabs value={activeTab} onValueChange={setActiveTab} className="w-full">
             <TabsList className="w-full md:w-max mb-6 flex flex-wrap md:flex-nowrap h-auto md:h-10">
                  {navItems.map(item => (
                    <TabsTrigger key={item.value} value={item.value} className="flex-1">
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
          
          <TabsContent value="log">
            <ActivityLogTab 
              activities={activitiesForLog}
              onAddActivity={handleAddActivity} 
              onUpdateActivity={handleUpdateActivity}
              onDeleteActivity={handleDeleteActivity}
              currentUser={currentUser}
            />
          </TabsContent>
          
           {isMotivator && (
            <TabsContent value="weighing">
                <WeighingTab
                  weighings={weighings.filter(w => w.uid === currentUser.id)}
                  wastePrices={wastePrices}
                  onAddWeighing={handleAddWeighing}
                  currentUser={currentUser}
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
        </Tabs>
      </main>

       <footer className="w-full border-t bg-card mt-auto">
        <div className="container flex items-center justify-center h-12 max-w-7xl">
          <p className="text-sm text-muted-foreground">
            created by @maleo2025
          </p>
        </div>
      </footer>
    </div>
  );
}
