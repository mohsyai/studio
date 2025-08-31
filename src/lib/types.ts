export type Activity = {
  id: string;
  date: Date;
  title: string;
  location: string;
  peopleInvolved: number;
  treesPlanted: number;
  photoUrl?: string;
  motivatorName: string;
  createdAt: Date;
};

export type Goal = {
  id: string;
  title: string;
  metric: 'treesPlanted' | 'peopleInvolved' | 'eventsOrganized' | 'wasteCollected';
  target: number;
  deadline: Date;
};

export type Kpi = {
  totalTrees: number;
  totalPeople: number;
  totalActivities: number;
  awarenessEvents: number;
  totalWaste: number;
};

export type GoalProgress = Goal & {
  current: number;
  progress: number;
};

export type ChartData = {
  month: string;
  PohonDitanam: number;
  OrangTerlibat: number;
};
