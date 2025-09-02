
"use client";

import { useEffect, useState, useMemo } from 'react';
import { useRouter } from 'next/navigation';
import Image from 'next/image';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from '@/components/ui/card';
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table';
import { useToast } from '@/hooks/use-toast';
import type { Weighing, WastePrice, User } from '@/lib/types';
import { ArrowLeft, Download, Calendar as CalendarIcon, Loader2 } from 'lucide-react';
import { format } from 'date-fns';
import { id } from 'date-fns/locale';
import { DateRange } from 'react-day-picker';
import { Popover, PopoverContent, PopoverTrigger } from '@/components/ui/popover';
import { Calendar } from '@/components/ui/calendar';
import { cn } from '@/lib/utils';
import jsPDF from 'jspdf';
import 'jspdf-autotable';
import { onAuthStateChanged } from 'firebase/auth';
import { auth, db } from '@/lib/firebase/config';
import { doc, onSnapshot, collection } from 'firebase/firestore';


export default function WeighingHistoryPage() {
    const router = useRouter();
    const { toast } = useToast();
    const [weighings, setWeighings] = useState<Weighing[]>([]);
    const [wastePrices, setWastePrices] = useState<WastePrice[]>([]);
    const [isMounted, setIsMounted] = useState(false);
    const [date, setDate] = useState<DateRange | undefined>();
    const [isDownloading, setIsDownloading] = useState(false);
    const [currentUser, setCurrentUser] = useState<User | null>(null);

    useEffect(() => {
        const unsubscribeAuth = onAuthStateChanged(auth, async (user) => {
            if (user) {
                const userDocRef = doc(db, 'users', user.uid);
                const unsubscribeUser = onSnapshot(userDocRef, (docSnap) => {
                    if (docSnap.exists() && (docSnap.data().role === 'admin' || docSnap.data().role === 'manager')) {
                        setCurrentUser({ id: docSnap.id, ...docSnap.data() } as User);
                    } else {
                        toast({ variant: 'destructive', title: 'Akses Ditolak', description: 'Hanya admin atau manajer yang dapat mengakses halaman ini.' });
                        router.push('/');
                    }
                    setIsMounted(true);
                });
                return () => unsubscribeUser();
            } else {
                router.push('/login');
            }
        });

        // Fetch static waste prices from localStorage
        const storedWastePrices = JSON.parse(localStorage.getItem('motivator-waste-prices') || '[]');
        setWastePrices(storedWastePrices);

        return () => unsubscribeAuth();
    }, [router, toast]);
    
    useEffect(() => {
        if (currentUser) {
            const weighingsCollectionRef = collection(db, 'weighings');
            const unsubscribeWeighings = onSnapshot(weighingsCollectionRef, (snapshot) => {
                const weighingsList = snapshot.docs.map(doc => {
                    const data = doc.data();
                    return { ...data, id: doc.id, date: data.date.toDate() } as Weighing;
                });
                setWeighings(weighingsList);
            });
            return () => unsubscribeWeighings();
        }
    }, [currentUser]);

    const getWasteNameById = (id: string) => {
        return wastePrices.find(wp => wp.id === id)?.name || 'Tidak diketahui';
    }

    const filteredWeighings = useMemo(() => {
        if (!date?.from && !date?.to) {
            return weighings;
        }
        return weighings.filter(weighing => {
            const weighingDate = weighing.date;
            if (date.from && weighingDate < date.from) return false;
            if (date.to) {
                const toDate = new Date(date.to);
                toDate.setHours(23, 59, 59, 999);
                if (weighingDate > toDate) return false;
            }
            return true;
        });
    }, [weighings, date]);


    const handleDownloadPdf = () => {
        if (filteredWeighings.length === 0) {
            toast({ variant: "destructive", title: "Tidak ada data", description: "Tidak ada data penimbangan pada rentang tanggal yang dipilih." });
            return;
        }
        setIsDownloading(true);
        try {
            const pdf = new jsPDF('l', 'mm', 'a4');
            const pageHeight = pdf.internal.pageSize.getHeight();
            const pageWidth = pdf.internal.pageSize.getWidth();
            const margin = 15;
            let yPos = margin;

            pdf.setFontSize(18);
            pdf.setFont('helvetica', 'bold');
            pdf.text('Laporan Aktivitas Penimbangan', pageWidth / 2, yPos, { align: 'center' });
            yPos += 10;
            
            pdf.setFontSize(10);
            pdf.setFont('helvetica', 'normal');
            const dateRangeText = date?.from 
                ? `Periode: ${format(date.from, 'd MMM yyyy', { locale: id })}` + (date.to ? ` - ${format(date.to, 'd MMM yyyy', { locale: id })}` : '')
                : 'Periode: Semua Data';
            pdf.text(dateRangeText, pageWidth / 2, yPos, { align: 'center' });
            yPos += 15;

            (pdf as any).autoTable({
                startY: yPos,
                head: [['No', 'Tanggal', 'Nama BSU', 'Motivator', 'Detail Sampah', 'Total Berat (kg)', 'Jml Nasabah']],
                body: filteredWeighings
                    .sort((a, b) => b.date.getTime() - a.date.getTime())
                    .map((weighing, index) => [
                        index + 1,
                        format(weighing.date, 'd MMM yyyy, HH:mm', { locale: id }),
                        weighing.bsuName,
                        weighing.motivatorName,
                        weighing.items.map(item => `${getWasteNameById(item.wasteId)}: ${item.weight} kg`).join('\n'),
                        weighing.items.reduce((sum, item) => sum + item.weight, 0),
                        weighing.customerCount
                    ]),
                theme: 'striped',
                headStyles: { fillColor: [22, 163, 74] },
                margin: { left: margin, right: margin },
                columnStyles: {
                    4: { cellWidth: 'auto' },
                }
            });

            pdf.save(`laporan-penimbangan-${format(new Date(), 'yyyy-MM-dd')}.pdf`);
        } catch (error) {
            console.error("Failed to generate PDF", error);
            toast({ variant: "destructive", title: "Gagal Membuat PDF", description: "Terjadi kesalahan saat membuat file PDF." });
        } finally {
            setIsDownloading(false);
        }
    };
    
    if (!isMounted) {
       return (
            <div className="flex items-center justify-center min-h-screen">
                <Loader2 className="w-8 h-8 animate-spin text-primary" />
            </div>
        );
    }

    return (
        <div className="container mx-auto p-4 md:p-8">
             <Button variant="outline" size="sm" className="mb-4" onClick={() => router.push('/')}>
                <ArrowLeft className="mr-2 h-4 w-4" />
                Kembali ke Dashboard
            </Button>
            <Card>
                <CardHeader>
                    <CardTitle>Riwayat Penimbangan Motivator</CardTitle>
                    <CardDescription>Lihat semua data penimbangan yang dicatat oleh motivator.</CardDescription>
                </CardHeader>
                <CardContent>
                    <div className="flex justify-between items-center mb-4 gap-2 flex-wrap">
                        <Popover>
                            <PopoverTrigger asChild>
                            <Button
                                id="date"
                                variant={"outline"}
                                className={cn(
                                "w-[300px] justify-start text-left font-normal",
                                !date && "text-muted-foreground"
                                )}
                            >
                                <CalendarIcon className="mr-2 h-4 w-4" />
                                {date?.from ? (
                                date.to ? (
                                    <>
                                    {format(date.from, "LLL dd, y")} -{" "}
                                    {format(date.to, "LLL dd, y")}
                                    </>
                                ) : (
                                    format(date.from, "LLL dd, y")
                                )
                                ) : (
                                <span>Pilih rentang tanggal</span>
                                )}
                            </Button>
                            </PopoverTrigger>
                            <PopoverContent className="w-auto p-0" align="start">
                            <Calendar
                                initialFocus
                                mode="range"
                                defaultMonth={date?.from}
                                selected={date}
                                onSelect={setDate}
                                numberOfMonths={2}
                            />
                            </PopoverContent>
                        </Popover>

                         <Button onClick={handleDownloadPdf} disabled={isDownloading}>
                            {isDownloading ? <Loader2 className="mr-2 h-4 w-4 animate-spin" /> : <Download className="mr-2 h-4 w-4" />}
                            Unduh Laporan
                        </Button>
                    </div>

                    <div className="border rounded-md">
                        <Table>
                            <TableHeader>
                                <TableRow>
                                    <TableHead>Tanggal</TableHead>
                                    <TableHead>Nama BSU</TableHead>
                                    <TableHead>Motivator</TableHead>
                                    <TableHead>Detail Sampah</TableHead>
                                    <TableHead>Total Berat</TableHead>
                                    <TableHead>Jml Nasabah</TableHead>
                                    <TableHead>Foto</TableHead>
                                </TableRow>
                            </TableHeader>
                            <TableBody>
                                {filteredWeighings.length > 0 ? (
                                    filteredWeighings
                                    .sort((a, b) => b.date.getTime() - a.date.getTime())
                                    .map(weighing => (
                                        <TableRow key={weighing.id}>
                                            <TableCell className="font-medium whitespace-nowrap">{format(weighing.date, 'd MMM yyyy, HH:mm', {locale: id})}</TableCell>
                                            <TableCell>{weighing.bsuName}</TableCell>
                                            <TableCell>{weighing.motivatorName}</TableCell>
                                            <TableCell className="max-w-[250px]">
                                                <ul className="list-disc list-inside text-sm">
                                                {weighing.items.map((item, index) => (
                                                    <li key={index}>
                                                    {getWasteNameById(item.wasteId)}: {item.weight} kg
                                                    </li>
                                                ))}
                                                </ul>
                                            </TableCell>
                                            <TableCell>{weighing.items.reduce((sum, item) => sum + item.weight, 0)} kg</TableCell>
                                            <TableCell>{weighing.customerCount}</TableCell>
                                            <TableCell>
                                                <div className="flex gap-2">
                                                    {weighing.photoUrls && weighing.photoUrls.length > 0 ? (
                                                    weighing.photoUrls.slice(0, 3).map((url, index) => (
                                                        <Image
                                                        key={index}
                                                        src={url}
                                                        alt={`Weighing ${weighing.id} photo ${index + 1}`}
                                                        width={48}
                                                        height={48}
                                                        className="rounded-md object-cover h-12 w-12"
                                                        />
                                                    ))
                                                    ) : (
                                                    <span className="text-xs text-muted-foreground">No Photo</span>
                                                    )}
                                                </div>
                                            </TableCell>
                                        </TableRow>
                                    ))
                                ) : (
                                    <TableRow>
                                        <TableCell colSpan={7} className="h-24 text-center">
                                            Tidak ada data penimbangan pada rentang tanggal ini.
                                        </TableCell>
                                    </TableRow>
                                )}
                            </TableBody>
                        </Table>
                    </div>
                </CardContent>
            </Card>
        </div>
    );
}
