"use client";

import { useState, useTransition, type FC } from 'react';
import type { Activity } from '@/lib/types';
import { analyzeActivityLogs } from '@/ai/flows/analyze-activity-logs-for-insights';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from '@/components/ui/card';
import { Alert, AlertDescription, AlertTitle } from "@/components/ui/alert"
import { Sparkles, Bot, AlertCircle } from 'lucide-react';
import { Skeleton } from './ui/skeleton';
import { useToast } from "@/hooks/use-toast";
import Image from 'next/image';

interface AiInsightsTabProps {
  activities: Activity[];
}

const AiInsightsTab: FC<AiInsightsTabProps> = ({ activities }) => {
  const { toast } = useToast();
  const [isPending, startTransition] = useTransition();
  const [insights, setInsights] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);

  const handleAnalyze = () => {
    if (activities.length === 0) {
      toast({
        variant: "destructive",
        title: "Tidak ada data",
        description: "Silakan tambahkan beberapa aktivitas sebelum meminta analisis.",
      });
      return;
    }

    startTransition(async () => {
      setError(null);
      setInsights(null);

      const activityLogs = activities
        .map(act => `Tanggal: ${act.date.toLocaleDateString()}, Lokasi: ${act.location}, Deskripsi: ${act.description}, Orang Terlibat: ${act.peopleInvolved}, Pohon Ditanam: ${act.treesPlanted}`)
        .join('\n');

      try {
        const result = await analyzeActivityLogs({ activityLogs });
        setInsights(result.insights);
      } catch (e) {
        console.error(e);
        setError("Gagal menghasilkan wawasan. Silakan coba lagi.");
        toast({
          variant: "destructive",
          title: "Terjadi Kesalahan",
          description: "Gagal berkomunikasi dengan layanan AI.",
        });
      }
    });
  };

  return (
    <Card className="max-w-4xl mx-auto">
      <CardHeader className="text-center">
        <div className="flex justify-center items-center mb-2">
            <Sparkles className="w-10 h-10 text-primary" />
        </div>
        <CardTitle className="text-2xl font-headline">Wawasan Berbasis AI</CardTitle>
        <CardDescription>
          Gunakan kecerdasan buatan untuk menganalisis log aktivitas Anda dan temukan inisiatif mana yang paling berdampak.
        </CardDescription>
      </CardHeader>
      <CardContent className="flex flex-col items-center space-y-6">
        <Button onClick={handleAnalyze} disabled={isPending}>
          {isPending ? 'Menganalisis...' : <><Bot className="mr-2 h-4 w-4" /> Hasilkan Wawasan</>}
        </Button>
        
        {error && (
            <Alert variant="destructive">
                <AlertCircle className="h-4 w-4" />
                <AlertTitle>Error</AlertTitle>
                <AlertDescription>{error}</AlertDescription>
            </Alert>
        )}

        {isPending && (
            <div className="w-full space-y-4 p-4 border rounded-lg">
                <Skeleton className="h-6 w-1/3" />
                <Skeleton className="h-4 w-full" />
                <Skeleton className="h-4 w-full" />
                <Skeleton className="h-4 w-4/5" />
            </div>
        )}

        {insights && (
            <Card className="w-full bg-background">
                <CardHeader>
                    <CardTitle className="flex items-center"><Sparkles className="mr-2 h-5 w-5 text-primary"/> Wawasan yang Dihasilkan</CardTitle>
                </CardHeader>
                <CardContent>
                    <div className="prose prose-sm dark:prose-invert max-w-none whitespace-pre-wrap font-body text-foreground">
                        {insights}
                    </div>
                </CardContent>
            </Card>
        )}
        
        {!isPending && !insights && !error && (
            <div className="text-center text-muted-foreground p-8">
                <Image 
                    src="https://picsum.photos/400/300" 
                    alt="AI Illustration" 
                    width={400} 
                    height={300} 
                    data-ai-hint="data analysis"
                    className="mx-auto rounded-lg shadow-md mb-4" 
                />
                <p>Klik tombol 'Hasilkan Wawasan' untuk memulai analisis.</p>
            </div>
        )}

      </CardContent>
    </Card>
  );
};

export default AiInsightsTab;
