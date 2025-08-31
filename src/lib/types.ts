export type Activity = {
  id: string;
  date: Date;
  description: string;
  location: string;
  peopleInvolved: number;
  treesPlanted: number;
};

export type Goal = {
  id: string;
  title: string;
  metric: 'treesPlanted' | 'peopleInvolved' | 'eventsOrganized';
  target: number;
  deadline: Date;
};

export type Kpi = {
  totalTrees: number;
  totalPeople: number;
  totalActivities: number;
  awarenessEvents: number;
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
