import { collection, addDoc, getDocs, doc, updateDoc, deleteDoc, query, where, getDoc, setDoc } from "firebase/firestore";
import { db } from "./config";
import type { User, Activity, Goal, Weighing, ManagementUser } from "@/lib/types";

// Collection references
const usersCollection = collection(db, "users");
const activitiesCollection = collection(db, "activities");
const goalsCollection = collection(db, "goals");
const weighingsCollection = collection(db, "weighings");
const managementUsersCollection = collection(db, "managementUsers");

// --- User Management ---
export const addUser = async (user: Omit<User, 'id'>) => {
    // Use a custom ID for users if needed, or let Firestore generate one
    const userRef = doc(usersCollection);
    await setDoc(doc(db, "users", userRef.id), { ...user, id: userRef.id });
    return userRef.id;
};

export const getUserById = async (userId: string): Promise<User | null> => {
    const docRef = doc(db, "users", userId);
    const docSnap = await getDoc(docRef);
    if (docSnap.exists()) {
        const data = docSnap.data();
        // Convert Firestore Timestamps to JS Dates if necessary
        // Assuming no timestamps in User type for now
        return { ...data, id: docSnap.id } as User;
    } else {
        return null;
    }
}

export const getUserByUsername = async (username: string): Promise<User | null> => {
    const q = query(usersCollection, where("username", "==", username));
    const querySnapshot = await getDocs(q);
    if (!querySnapshot.empty) {
        const userDoc = querySnapshot.docs[0];
        return { ...userDoc.data(), id: userDoc.id } as User;
    }
    return null;
};

export const getUsers = async (): Promise<User[]> => {
    const snapshot = await getDocs(usersCollection);
    return snapshot.docs.map(doc => ({ ...doc.data(), id: doc.id } as User));
};

export const updateUser = async (userId: string, data: Partial<User>) => {
    const userRef = doc(db, "users", userId);
    await updateDoc(userRef, data);
};

// --- Activity Management ---
export const addActivity = async (activity: Omit<Activity, 'id'>) => {
    return await addDoc(activitiesCollection, activity);
};

export const getActivities = async (): Promise<Activity[]> => {
    const snapshot = await getDocs(activitiesCollection);
    return snapshot.docs.map(doc => {
        const data = doc.data();
        return {
            ...data,
            id: doc.id,
            date: data.date.toDate(),
            createdAt: data.createdAt.toDate(),
        } as Activity;
    });
};

export const updateActivity = async (activityId: string, data: Partial<Activity>) => {
    const activityRef = doc(db, "activities", activityId);
    await updateDoc(activityRef, data);
};

export const deleteActivity = async (activityId: string) => {
    await deleteDoc(doc(db, "activities", activityId));
};

// --- Goal Management ---
export const addGoal = async (goal: Omit<Goal, 'id'>) => {
    return await addDoc(goalsCollection, goal);
};

export const getGoals = async (): Promise<Goal[]> => {
    const snapshot = await getDocs(goalsCollection);
    return snapshot.docs.map(doc => {
        const data = doc.data();
        return {
            ...data,
            id: doc.id,
            deadline: data.deadline.toDate(),
        } as Goal;
    });
};

export const updateGoal = async (goalId: string, data: Partial<Goal>) => {
    const goalRef = doc(db, "goals", goalId);
    await updateDoc(goalRef, data);
};

export const deleteGoal = async (goalId: string) => {
    await deleteDoc(doc(db, "goals", goalId));
};


// --- Weighing Management ---
export const addWeighing = async (weighing: Omit<Weighing, 'id'>) => {
    return await addDoc(weighingsCollection, weighing);
};

export const getWeighings = async (): Promise<Weighing[]> => {
    const snapshot = await getDocs(weighingsCollection);
    return snapshot.docs.map(doc => {
        const data = doc.data();
        return {
            ...data,
            id: doc.id,
            date: data.date.toDate(),
        } as Weighing;
    });
};

// --- Customer (ManagementUser) Management ---
export const addManagementUser = async (user: Omit<ManagementUser, 'id'>) => {
    return await addDoc(managementUsersCollection, user);
};

export const getManagementUsers = async (): Promise<ManagementUser[]> => {
    const snapshot = await getDocs(managementUsersCollection);
    return snapshot.docs.map(doc => ({ ...doc.data(), id: doc.id } as ManagementUser));
};

export const updateManagementUser = async (userId: string, data: Partial<ManagementUser>) => {
    const userRef = doc(db, "managementUsers", userId);
    await updateDoc(userRef, data);
};

export const deleteManagementUser = async (userId: string) => {
    await deleteDoc(doc(db, "managementUsers", userId));
};
