import React, { createContext, useContext, useState, useEffect } from 'react';
import { User } from '../types';
import { api, setCurrentUserId } from '../lib/api';

interface AuthContextType {
  currentUser: User | null;
  users: User[];
  studentUsers: User[];
  cohortStudents: User[];
  mentorUsers: User[];
  mentorUser: User | null;
  adminUser: User | null;
  recruiterUser: User | null;
  isLoading: boolean;
  activeStudentId: string;
  activePortal: 'student' | 'mentor' | 'admin' | 'recruiter' | null;
  login: (userId: string) => void;
  logout: () => void;
  setActiveStudentId: (studentId: string) => void;
  refreshUsers: () => Promise<void>;
}

const AuthContext = createContext<AuthContextType | undefined>(undefined);

export const AuthProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const [users, setUsers] = useState<User[]>([]);
  const [currentUser, setCurrentUser] = useState<User | null>(null);
  const [activeStudentId, setActiveStudentId] = useState<string>('std_arjun');
  const [activePortal, setActivePortal] = useState<'student' | 'mentor' | 'admin' | 'recruiter' | null>(null);
  const [isLoading, setIsLoading] = useState<boolean>(true);

  const loadUsers = async () => {
    try {
      setIsLoading(true);
      const userList = await api.getUsers();
      setUsers(userList);

      // Check saved session in localStorage
      const savedUserId = localStorage.getItem('cse_twin_user_id');
      if (savedUserId) {
        const savedUser = userList.find(u => u.id === savedUserId);
        if (savedUser) {
          setCurrentUser(savedUser);
          setCurrentUserId(savedUser.id);
          setActivePortal(savedUser.role);
          if (savedUser.studentId) {
            setActiveStudentId(savedUser.studentId);
          } else if (savedUser.role === 'mentor') {
            const mId = savedUser.mentorId || (savedUser.id === 'usr_mnt_shalini' ? 'mnt_shalini' : 'mnt_ramesh');
            const mentees = userList.filter(u => u.role === 'student' && (
              u.studentMentorId === mId ||
              (mId === 'mnt_shalini'
                ? ['std_sneha', 'std_vikram', 'std_divya', 'std_aditya', 'std_meera'].includes(u.studentId || '')
                : ['std_arjun', 'std_priya', 'std_rohan', 'std_ananya', 'std_siddharth'].includes(u.studentId || ''))
            ));
            if (mentees.length > 0 && mentees[0].studentId) {
              setActiveStudentId(mentees[0].studentId);
            }
          }
        }
      }
    } catch (err) {
      console.error('Failed to load users', err);
    } finally {
      setIsLoading(false);
    }
  };

  useEffect(() => {
    loadUsers();
  }, []);

  const login = (userId: string) => {
    const user = users.find(u => u.id === userId);
    if (user) {
      setCurrentUser(user);
      setCurrentUserId(user.id);
      setActivePortal(user.role);
      localStorage.setItem('cse_twin_user_id', user.id);
      if (user.studentId) {
        setActiveStudentId(user.studentId);
      } else if (user.role === 'mentor') {
        const mId = user.mentorId || (user.id === 'usr_mnt_shalini' ? 'mnt_shalini' : 'mnt_ramesh');
        const mentees = users.filter(u => u.role === 'student' && (
          u.studentMentorId === mId ||
          (mId === 'mnt_shalini'
            ? ['std_sneha', 'std_vikram', 'std_divya', 'std_aditya', 'std_meera'].includes(u.studentId || '')
            : ['std_arjun', 'std_priya', 'std_rohan', 'std_ananya', 'std_siddharth'].includes(u.studentId || ''))
        ));
        if (mentees.length > 0 && mentees[0].studentId) {
          setActiveStudentId(mentees[0].studentId);
        }
      }
    }
  };

  const logout = () => {
    setCurrentUser(null);
    setActivePortal(null);
    localStorage.removeItem('cse_twin_user_id');
  };

  const studentUsers = users.filter(u => u.role === 'student');
  const mentorUsers = users.filter(u => u.role === 'mentor');

  const cohortStudents = currentUser?.role === 'mentor'
    ? studentUsers.filter(st => {
        const mId = currentUser.mentorId || (currentUser.id === 'usr_mnt_shalini' ? 'mnt_shalini' : 'mnt_ramesh');
        if (st.studentMentorId) {
          return st.studentMentorId === mId;
        }
        return mId === 'mnt_shalini'
          ? ['std_sneha', 'std_vikram', 'std_divya', 'std_aditya', 'std_meera'].includes(st.studentId || '')
          : ['std_arjun', 'std_priya', 'std_rohan', 'std_ananya', 'std_siddharth'].includes(st.studentId || '');
      })
    : studentUsers;

  const mentorUser = mentorUsers[0] || null;
  const adminUser = users.find(u => u.role === 'admin') || null;
  const recruiterUser = users.find(u => u.role === 'recruiter') || null;

  return (
    <AuthContext.Provider
      value={{
        currentUser,
        users,
        studentUsers,
        cohortStudents,
        mentorUsers,
        mentorUser,
        adminUser,
        recruiterUser,
        isLoading,
        activeStudentId,
        activePortal,
        login,
        logout,
        setActiveStudentId,
        refreshUsers: loadUsers
      }}
    >
      {children}
    </AuthContext.Provider>
  );
};

export function useAuth() {
  const context = useContext(AuthContext);
  if (!context) {
    throw new Error('useAuth must be used within an AuthProvider');
  }
  return context;
}
