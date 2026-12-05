import { createContext, useContext, useState, useEffect, useCallback, useMemo } from 'react';
import {
  currentUser as defaultUser,
  skills as defaultSkills,
  initialExchanges,
  initialReviews,
  initialReports,
  initialTransactions,
  initialSessions,
  students as defaultStudents,
  categoryDefinitions,
  getDynamicCategories,
} from '../data/mockData';
import { supabase, isSupabaseConfigured } from '../lib/supabase';

const AppContext = createContext(null);

// ---- LocalStorage helpers ----
const load = (key, fallback) => {
  try {
    const raw = localStorage.getItem(key);
    return raw ? JSON.parse(raw) : fallback;
  } catch {
    return fallback;
  }
};

const save = (key, value) => {
  try {
    localStorage.setItem(key, JSON.stringify(value));
  } catch {
    /* ignore storage quota limits */
  }
};

const isDevDemoExplicitlyActive = () => {
  try {
    return localStorage.getItem('tt_dev_demo_active') === 'true';
  } catch {
    return false;
  }
};

export function AppProvider({ children }) {
  // ---- Core States ----
  const [studentsList, setStudentsList] = useState(() => load('tt_students', defaultStudents));
  
  // Requirement 1: On first visit, do NOT automatically log in a demo persona.
  // Initial user is null unless dev demo was explicitly toggled or Supabase restores session.
  const [user, setUser] = useState(() => {
    if (isDevDemoExplicitlyActive()) {
      return load('tt_user', defaultUser);
    }
    const cached = load('tt_user', null);
    if (cached && cached.id) {
      return cached;
    }
    return null;
  });

  const [skillsList, setSkillsList] = useState(() => load('tt_skills', defaultSkills));
  const [exchanges, setExchanges] = useState(() => load('tt_exchanges', initialExchanges));
  const [transactions, setTransactions] = useState(() => load('tt_transactions', initialTransactions));
  const [sessions, setSessions] = useState(() => load('tt_sessions', initialSessions));
  const [sessionMessages, setSessionMessages] = useState(() => load('tt_session_messages', []));
  const [reviews, setReviews] = useState(() => load('tt_reviews', initialReviews));
  const [reports, setReports] = useState(() => load('tt_reports', initialReports));

  // ---- Auth & UI States ----
  const [authSession, setAuthSession] = useState(null);
  const [authMode, setAuthMode] = useState(() => {
    if (isDevDemoExplicitlyActive()) return 'demo';
    return 'unauthenticated';
  });
  const [isAuthLoading, setIsAuthLoading] = useState(() => Boolean(isSupabaseConfigured && supabase));
  const [toast, setToast] = useState(null);

  // ---- LocalStorage Synchronization ----
  useEffect(() => save('tt_students', studentsList), [studentsList]);
  useEffect(() => {
    if (user) {
      save('tt_user', user);
    }
  }, [user]);
  useEffect(() => save('tt_skills', skillsList), [skillsList]);
  useEffect(() => save('tt_exchanges', exchanges), [exchanges]);
  useEffect(() => save('tt_transactions', transactions), [transactions]);
  useEffect(() => save('tt_sessions', sessions), [sessions]);
  useEffect(() => save('tt_session_messages', sessionMessages), [sessionMessages]);
  useEffect(() => save('tt_reviews', reviews), [reviews]);
  useEffect(() => save('tt_reports', reports), [reports]);
  useEffect(() => save('tt_auth_mode', authMode), [authMode]);

  // Toast auto-dismiss
  useEffect(() => {
    if (toast) {
      const timer = setTimeout(() => setToast(null), 3500);
      return () => clearTimeout(timer);
    }
  }, [toast]);

  const showToast = useCallback((message, type = 'success') => {
    setToast({ message, type });
  }, []);

  // ---- Dynamic Category Counts ----
  const categories = useMemo(() => {
    return getDynamicCategories(skillsList);
  }, [skillsList]);

  // Helper to find student by ID (checks current user, state list, and defaults)
  const getStudent = useCallback(
    (id) => {
      if (user && user.id === id) return user;
      const foundInList = studentsList.find((s) => s.id === id);
      if (foundInList) return foundInList;
      return defaultStudents.find((s) => s.id === id) || {
        id,
        name: 'Student Partner',
        college: 'Campus',
        avatar: 'https://picsum.photos/id/1012/100/100',
        year: 'Undergraduate',
        credits: 10,
      };
    },
    [user, studentsList]
  );

  // ---- Supabase Session Listener & Profile Sync ----
  // ---- Supabase Session Listener & Profile Sync ----
  const syncSupabaseProfile = useCallback(async (authUser) => {
    if (!authUser?.id) return null;
    try {
      // 1. Fetch real user profile from Supabase
      const { data: profile, error } = await supabase
        .from('profiles')
        .select('*')
        .eq('id', authUser.id)
        .maybeSingle();

      if (error) {
        console.warn('[TimeTrade Auth] Error fetching profile:', error.message);
      }

      let currentProfile = profile;

      // Only insert default record if the profile definitely does not exist yet and query didn't error
      if (!currentProfile && !error) {
        const isMetadataCompleted = Boolean(authUser.user_metadata?.onboarding_completed);
        const defaultProf = {
          id: authUser.id,
          name: authUser.user_metadata?.full_name || authUser.user_metadata?.name || authUser.email?.split('@')[0] || 'Student',
          email: authUser.email,
          avatar_url: authUser.user_metadata?.avatar_url || authUser.user_metadata?.picture || 'https://picsum.photos/id/1012/200/200',
          bio: 'Campus student on TimeTrade',
          college: authUser.user_metadata?.college || 'University Campus',
          course: authUser.user_metadata?.course || 'B.Tech CSE',
          year: authUser.user_metadata?.year || '2nd Year B.Tech CSE',
          credits: 10,
          hours_helped: 0,
          hours_learned: 0,
          onboarding_completed: isMetadataCompleted,
          skills_wanted: [],
        };
        const { data: created, error: insertError } = await supabase
          .from('profiles')
          .insert(defaultProf)
          .select()
          .maybeSingle();

        if (created) {
          currentProfile = created;
        } else if (insertError) {
          // If insert conflicted with trigger-created row, re-select
          const { data: existing } = await supabase
            .from('profiles')
            .select('*')
            .eq('id', authUser.id)
            .maybeSingle();
          if (existing) currentProfile = existing;
        }
      }

      // 2. Check teacher skills offered in database
      let offeredSkillIds = [];
      try {
        const { data: teacherSkills } = await supabase
          .from('teacher_skills')
          .select('skill_id, status, evidence_url, certificate_file_path, certificate_url, portfolio_url, experience_notes, ai_analysis, ai_analysis_status')
          .eq('teacher_id', authUser.id);
        if (teacherSkills && teacherSkills.length > 0) {
          offeredSkillIds = teacherSkills.map((t) => t.skill_id);
          // Sync skills in state with real teacher skills metadata
          setSkillsList((prev) =>
            prev.map((s) => {
              const matched = teacherSkills.find((ts) => ts.skill_id === s.id);
              if (matched) {
                return {
                  ...s,
                  verificationStatus: matched.status,
                  verified: matched.status === 'verified',
                  verificationEvidence: matched.evidence_url || matched.certificate_url || s.verificationEvidence,
                  certificateFilePath: matched.certificate_file_path || s.certificateFilePath,
                  certificateUrl: matched.certificate_url || s.certificateUrl,
                  portfolioUrl: matched.portfolio_url || s.portfolioUrl,
                  experienceNotes: matched.experience_notes || s.experienceNotes,
                  aiAnalysis: matched.ai_analysis || s.aiAnalysis || null,
                  aiAnalysisStatus: matched.ai_analysis_status || s.aiAnalysisStatus || 'not_analyzed',
                };
              }
              return s;
            })
          );
        }
      } catch {
        /* teacher_skills fallback */
      }

      // 3. Fetch real user exchanges (User isolation: only load exchanges where user is participant)
      try {
        const { data: dbExchanges } = await supabase
          .from('exchanges')
          .select('*')
          .or(`requester_id.eq.${authUser.id},provider_id.eq.${authUser.id}`);

        if (dbExchanges) {
          const mappedExchanges = dbExchanges.map((e) => ({
            id: e.id,
            skillId: e.skill_id,
            requesterId: e.requester_id,
            providerId: e.provider_id,
            status: e.status,
            duration: e.duration || 1,
            message: e.message || '',
            preferredSlots: e.preferred_slots || [],
            confirmedSlot: e.confirmed_slot || null,
            expiresAt: e.expires_at,
            requestedAt: e.requested_at ? e.requested_at.split('T')[0] : '',
            completedAt: e.completed_at ? e.completed_at.split('T')[0] : null,
          }));
          setExchanges(mappedExchanges);
        }
      } catch (exErr) {
        console.warn('[TimeTrade] Real exchanges sync warning:', exErr);
      }

      // 4. Fetch real user credit transactions ledger
      try {
        const { data: dbTx } = await supabase
          .from('credit_transactions')
          .select('*')
          .eq('user_id', authUser.id)
          .order('created_at', { ascending: false });

        if (dbTx && dbTx.length > 0) {
          const mappedTx = dbTx.map((tx) => ({
            id: tx.id,
            userId: tx.user_id,
            exchangeId: tx.exchange_id,
            amount: tx.amount,
            type: tx.transaction_type,
            balanceAfter: tx.balance_after,
            description: tx.description,
            date: tx.created_at ? tx.created_at.split('T')[0] : '',
          }));
          setTransactions(mappedTx);
        } else {
          // Initialize ledger with signup bonus if empty
          setTransactions([
            {
              id: `tx_init_${authUser.id}`,
              userId: authUser.id,
              exchangeId: null,
              amount: 10,
              type: 'signup_bonus',
              balanceAfter: currentProfile?.credits ?? 10,
              description: 'Welcome bonus: 10 Time Credits',
              date: currentProfile?.created_at ? currentProfile.created_at.split('T')[0] : new Date().toISOString().split('T')[0],
            },
          ]);
        }
      } catch (txErr) {
        console.warn('[TimeTrade] Real transactions sync warning:', txErr);
      }

      // Read onboarding completion strictly from persisted database record, falling back to auth metadata
      const onboardingCompleted = currentProfile
        ? Boolean(currentProfile.onboarding_completed)
        : Boolean(authUser.user_metadata?.onboarding_completed);

      const synchedUser = {
        id: authUser.id,
        name: currentProfile?.name || authUser.user_metadata?.full_name || authUser.email?.split('@')[0] || 'Student',
        email: currentProfile?.email || authUser.email,
        avatar: currentProfile?.avatar_url || 'https://picsum.photos/id/1012/200/200',
        bio: currentProfile?.bio ?? 'Campus skill trader on TimeTrade',
        college: currentProfile?.college || authUser.user_metadata?.college || 'University Campus',
        course: currentProfile?.course || authUser.user_metadata?.course || 'B.Tech CSE',
        year: currentProfile?.year || authUser.user_metadata?.year || '2nd Year B.Tech CSE',
        credits: currentProfile?.credits ?? 10,
        hoursHelped: currentProfile?.hours_helped ?? 0,
        hoursLearned: currentProfile?.hours_learned ?? 0,
        skillsOffered: offeredSkillIds,
        skillsWanted: currentProfile?.skills_wanted || [],
        role: currentProfile?.role || 'student',
        onboardingCompleted,
        joinedDate: currentProfile?.created_at ? currentProfile.created_at.split('T')[0] : new Date().toISOString().split('T')[0],
      };

      setUser(synchedUser);
      return synchedUser;
    } catch (err) {
      console.warn('[TimeTrade Auth] syncProfile fallback:', err);
      return null;
    }
  }, []);

  // ---- Initial Auth Session Check ----
  useEffect(() => {
    let mounted = true;
    let syncInProgress = false;

    if (!isSupabaseConfigured || !supabase) {
      return;
    }

    // 1. Initial session check
    supabase.auth.getSession().then(async ({ data: { session }, error }) => {
      if (!mounted) return;
      if (error) {
        console.warn('[TimeTrade Auth] Session check error:', error.message);
        setIsAuthLoading(false);
        return;
      }
      if (session?.user) {
        setAuthSession(session);
        setAuthMode('supabase');
        localStorage.removeItem('tt_dev_demo_active');
        syncInProgress = true;
        try {
          await syncSupabaseProfile(session.user);
        } finally {
          syncInProgress = false;
          if (mounted) setIsAuthLoading(false);
        }
      } else {
        if (!isDevDemoExplicitlyActive()) {
          setUser(null);
          setAuthMode('unauthenticated');
        }
        setIsAuthLoading(false);
      }
    });

    // 2. Listen to auth changes
    const {
      data: { subscription },
    } = supabase.auth.onAuthStateChange(async (event, session) => {
      if (!mounted) return;

      if (event === 'SIGNED_OUT') {
        setAuthSession(null);
        setAuthMode('unauthenticated');
        setUser(null);
        localStorage.removeItem('tt_user');
        setIsAuthLoading(false);
        return;
      }

      // Avoid redundant concurrent profile sync on initial session load
      if (event === 'INITIAL_SESSION' && syncInProgress) {
        return;
      }

      setAuthSession(session);
      if (session?.user) {
        setAuthMode('supabase');
        localStorage.removeItem('tt_dev_demo_active');
        if (!syncInProgress) {
          syncInProgress = true;
          try {
            await syncSupabaseProfile(session.user);
          } finally {
            syncInProgress = false;
          }
        }
      } else {
        if (!isDevDemoExplicitlyActive()) {
          setUser(null);
          setAuthMode('unauthenticated');
        }
      }
      setIsAuthLoading(false);
    });

    return () => {
      mounted = false;
      subscription?.unsubscribe();
    };
  }, [syncSupabaseProfile]);

  // ---- Periodic Stale Exchanges Expiry Mechanism ----
  const checkAndExpireExchanges = useCallback(async () => {
    const now = Date.now();
    setExchanges((prev) => {
      let changed = false;
      const updated = prev.map((e) => {
        if (e.status === 'pending') {
          const isExpired = e.expiresAt && new Date(e.expiresAt).getTime() <= now;
          if (isExpired) {
            changed = true;
            return { ...e, status: 'expired' };
          }
        }
        return e;
      });
      return changed ? updated : prev;
    });

    if (isSupabaseConfigured && supabase) {
      try {
        await supabase.rpc('expire_stale_exchanges');
      } catch {
        /* ignore missing RPC */
      }
    }
  }, []);

  useEffect(() => {
    checkAndExpireExchanges();
    const timer = setInterval(checkAndExpireExchanges, 30000); // Check every 30s
    return () => clearInterval(timer);
  }, [checkAndExpireExchanges]);

  // ---- Authentication Actions ----

  // 1. Sign In with Email & Password
  const signInWithEmail = useCallback(
    async (email, password) => {
      if (!isSupabaseConfigured || !supabase) {
        showToast('Supabase is not configured. Switching to Demo Mode.', 'warning');
        return { success: false, error: 'Supabase credentials missing' };
      }
      setIsAuthLoading(true);
      try {
        const { data, error } = await supabase.auth.signInWithPassword({ email, password });
        if (error) throw error;
        setAuthSession(data.session);
        setAuthMode('supabase');
        localStorage.removeItem('tt_dev_demo_active');
        const userProfile = await syncSupabaseProfile(data.user);
        showToast(`Welcome back, ${userProfile?.name || data.user.email}!`);
        return { success: true, user: userProfile };
      } catch (err) {
        showToast(err.message || 'Login failed', 'error');
        return { success: false, error: err.message };
      } finally {
        setIsAuthLoading(false);
      }
    },
    [syncSupabaseProfile, showToast]
  );

  // 2. Sign Up with Email & Password
  const signUpWithEmail = useCallback(
    async (email, password, fullName, college = 'IIT Delhi', course = 'B.Tech CSE', year = '2nd Year B.Tech CSE') => {
      if (!isSupabaseConfigured || !supabase) {
        // Fallback for development if offline
        const newDemoUser = {
          id: `u_${Date.now()}`,
          name: fullName || email.split('@')[0],
          email,
          college,
          course,
          year,
          avatar: 'https://picsum.photos/id/1012/200/200',
          bio: 'College student sharing skills and learning on TimeTrade.',
          credits: 10,
          hoursHelped: 0,
          hoursLearned: 0,
          skillsOffered: [],
          skillsWanted: [],
          totalExchanges: 0,
          onboardingCompleted: false,
          joinedDate: new Date().toISOString().split('T')[0],
        };
        setUser(newDemoUser);
        setStudentsList((prev) => [newDemoUser, ...prev]);
        setAuthMode('demo');
        localStorage.setItem('tt_dev_demo_active', 'true');
        showToast(`Account created! Complete your profile to get started.`);
        return { success: true, user: newDemoUser };
      }

      setIsAuthLoading(true);
      try {
        const { data, error } = await supabase.auth.signUp({
          email,
          password,
          options: {
            data: {
              full_name: fullName,
              college,
              course,
              year,
            },
          },
        });
        if (error) throw error;

        if (data.session) {
          setAuthSession(data.session);
          setAuthMode('supabase');
          localStorage.removeItem('tt_dev_demo_active');
          const profile = await syncSupabaseProfile(data.user);
          showToast(`Account created! Welcome to TimeTrade, ${fullName || email}!`);
          return { success: true, user: profile, session: data.session };
        } else {
          showToast('Registration successful! Please confirm your email address or log in.');
          return { success: true, user: data.user, requiresConfirmation: true };
        }
      } catch (err) {
        showToast(err.message || 'Registration failed', 'error');
        return { success: false, error: err.message };
      } finally {
        setIsAuthLoading(false);
      }
    },
    [syncSupabaseProfile, showToast]
  );

  // 3. Google OAuth
  const signInWithGoogle = useCallback(async () => {
    if (!isSupabaseConfigured || !supabase) {
      showToast('Google OAuth requires valid Supabase credentials in .env', 'warning');
      return;
    }
    try {
      const { error } = await supabase.auth.signInWithOAuth({
        provider: 'google',
        options: {
          redirectTo: `${window.location.origin}/`,
        },
      });
      if (error) throw error;
    } catch (err) {
      showToast(err.message || 'Google sign-in failed', 'error');
    }
  }, [showToast]);

  // 4. Sign Out
  const signOut = useCallback(async () => {
    if (isSupabaseConfigured && supabase) {
      try {
        await supabase.auth.signOut();
      } catch (err) {
        console.warn('[TimeTrade] Sign out error:', err);
      }
    }
    localStorage.removeItem('tt_dev_demo_active');
    localStorage.removeItem('tt_user');
    localStorage.removeItem('tt_auth_mode');
    setAuthSession(null);
    setAuthMode('unauthenticated');
    setUser(null);
    showToast('You have been signed out.');
  }, [showToast]);

  // 5. Developer / Demo Sandbox Activation (Disabled by default in normal mode)
  const enableDevDemo = useCallback(
    (personaId = 'u1') => {
      const persona = defaultStudents.find((s) => s.id === personaId) || defaultUser;
      localStorage.setItem('tt_dev_demo_active', 'true');
      setUser({ ...persona, onboardingCompleted: true });
      setAuthMode('demo');
      showToast(`Dev Demo active: ${persona.name} (${persona.year})`);
      return persona;
    },
    [showToast]
  );

  const switchDemoUser = useCallback(
    (personaId) => {
      enableDevDemo(personaId);
    },
    [enableDevDemo]
  );

  // ---- Guided Onboarding & Profile Actions ----

  // Complete Onboarding Flow
  const completeOnboarding = useCallback(
    async ({ profile, teachingSkills = [], learningSkills = [] }) => {
      const activeUserId = authSession?.user?.id || user?.id;
      if (!activeUserId) return { success: false, error: 'Not authenticated' };

      const updatedProfile = {
        name: profile.name || user?.name || 'Student',
        college: profile.college || user?.college || 'University Campus',
        course: profile.course || user?.course || 'B.Tech CSE',
        year: profile.year || user?.year || '2nd Year B.Tech CSE',
        bio: profile.bio || user?.bio || '',
        avatar: profile.avatar || user?.avatar || 'https://picsum.photos/id/1012/200/200',
        skillsWanted: learningSkills,
        onboardingCompleted: true,
      };

      // Create skills list from onboarding
      const newSkillsToAdd = [];
      for (const teach of teachingSkills) {
        const hasEvidence = Boolean(teach.certificateUrl || teach.portfolioUrl || teach.certificateFilePath);
        const newSkill = {
          id: `s_${Date.now()}_${Math.random().toString(36).substring(2, 6)}`,
          title: teach.title,
          description: teach.description || `Peer tutoring in ${teach.title}`,
          category: teach.category || 'Programming',
          creditsPerHour: 1,
          providerId: activeUserId,
          image: teach.image || 'https://picsum.photos/id/1/600/400',
          rating: 5.0,
          reviewCount: 0,
          verified: false, // Requirement 3: Never auto-verified!
          verificationStatus: hasEvidence ? 'pending_review' : 'self-declared',
          verificationEvidence: teach.certificateUrl || teach.portfolioUrl || '',
          certificateFilePath: teach.certificateFilePath || null,
          certificateUrl: teach.certificateUrl || null,
          portfolioUrl: teach.portfolioUrl || '',
          experienceNotes: teach.experienceNotes || '',
          aiAnalysis: teach.aiAnalysis || null,
          aiAnalysisStatus: teach.aiAnalysis?.match_verdict || teach.aiAnalysis?.status || 'not_analyzed',
          verificationNote: hasEvidence ? 'Evidence submitted — Awaiting Moderator Review' : 'Self-declared by student',
          tags: [teach.category || 'Skill', teach.title],
          availability: teach.availability || 'Flexible',
          createdAt: new Date().toISOString().split('T')[0],
        };
        newSkillsToAdd.push(newSkill);
      }

      setUser((prev) => ({
        ...prev,
        ...updatedProfile,
        id: activeUserId,
        onboardingCompleted: true,
        skillsOffered: [...(prev?.skillsOffered || []), ...newSkillsToAdd.map((s) => s.id)],
      }));

      if (newSkillsToAdd.length > 0) {
        setSkillsList((prev) => [...newSkillsToAdd, ...prev]);
      }

      // Supabase Remote Sync
      if (isSupabaseConfigured && supabase && authSession) {
        try {
          const { error: profileUpsertError } = await supabase
            .from('profiles')
            .upsert({
              id: activeUserId,
              name: updatedProfile.name,
              college: updatedProfile.college,
              course: updatedProfile.course,
              year: updatedProfile.year,
              bio: updatedProfile.bio,
              avatar_url: updatedProfile.avatar,
              skills_wanted: learningSkills,
              onboarding_completed: true,
              updated_at: new Date().toISOString(),
            });

          if (profileUpsertError) {
            console.error('[TimeTrade] Onboarding remote profile error:', profileUpsertError);
            throw profileUpsertError;
          }

          // Also persist flag into auth user metadata for redundancy across sessions
          await supabase.auth.updateUser({
            data: {
              onboarding_completed: true,
              full_name: updatedProfile.name,
              college: updatedProfile.college,
              course: updatedProfile.course,
              year: updatedProfile.year,
            },
          }).catch(() => {});

          for (const skill of newSkillsToAdd) {
            await supabase.from('skills').upsert({
              id: skill.id,
              title: skill.title,
              description: skill.description,
              category: skill.category,
              credits_per_hour: 1,
              tags: skill.tags,
              availability: skill.availability,
              image_url: skill.image,
            });

            await supabase.from('teacher_skills').upsert({
              teacher_id: activeUserId,
              skill_id: skill.id,
              status: 'pending_review',
              evidence_url: skill.certificateUrl || skill.portfolioUrl,
              certificate_file_path: skill.certificateFilePath,
              certificate_url: skill.certificateUrl,
              portfolio_url: skill.portfolioUrl,
              experience_notes: skill.experienceNotes,
              ai_analysis: skill.aiAnalysis || null,
              ai_analysis_status: skill.aiAnalysisStatus || 'not_analyzed',
              ai_analyzed_at: skill.aiAnalysis?.analyzed_at || null,
            });
          }
        } catch (err) {
          console.warn('[TimeTrade] Onboarding remote sync error:', err);
        }
      }

      showToast('Profile setup complete! Welcome to TimeTrade (+10 Credits)');
      return { success: true };
    },
    [user, authSession, showToast]
  );

  // Upload certificate to Supabase Storage (private bucket 'certificates')
  const uploadCertificate = useCallback(
    async (file, skillId) => {
      if (!file) throw new Error('No certificate file provided');

      const allowedTypes = ['application/pdf', 'image/jpeg', 'image/png', 'image/webp'];
      if (!allowedTypes.includes(file.type)) {
        throw new Error('Invalid file type. Please upload a PDF or image (JPEG, PNG, WebP).');
      }

      const maxSize = 5 * 1024 * 1024; // 5 MB limit
      if (file.size > maxSize) {
        throw new Error('File exceeds maximum size limit of 5 MB.');
      }

      const userId = user?.id || 'demo_user';
      const fileExt = file.name.split('.').pop() || 'pdf';
      const filePath = `${userId}/${skillId || 'skill'}_${Date.now()}.${fileExt}`;

      let resultUrl = URL.createObjectURL(file); // preview fallback

      if (isSupabaseConfigured && supabase && authSession) {
        try {
          const { error: uploadError } = await supabase.storage
            .from('certificates')
            .upload(filePath, file, {
              cacheControl: '3600',
              upsert: true,
            });

          if (uploadError) {
            console.warn('[TimeTrade Storage] Upload failed:', uploadError.message);
          } else {
            // Private bucket: generate signed URL valid for 7 days
            const { data: signedData } = await supabase.storage
              .from('certificates')
              .createSignedUrl(filePath, 60 * 60 * 24 * 7);

            if (signedData?.signedUrl) {
              resultUrl = signedData.signedUrl;
            }
          }
        } catch (err) {
          console.warn('[TimeTrade Storage] Exception:', err);
        }
      }

      return {
        filePath,
        url: resultUrl,
        fileName: file.name,
        fileSize: file.size,
        fileType: file.type,
      };
    },
    [user?.id, authSession]
  );

  // Update profile
  const updateProfile = useCallback(
    async (updates) => {
      const activeUserId = authSession?.user?.id || user?.id;
      if (!activeUserId) return;

      setUser((prev) => ({ ...prev, ...updates }));
      setStudentsList((prev) => prev.map((s) => (s.id === activeUserId ? { ...s, ...updates } : s)));

      if (isSupabaseConfigured && supabase && authSession) {
        try {
          const dbUpdates = {
            updated_at: new Date().toISOString(),
          };
          if (updates.name !== undefined) dbUpdates.name = updates.name;
          if (updates.college !== undefined) dbUpdates.college = updates.college;
          if (updates.course !== undefined) dbUpdates.course = updates.course;
          if (updates.year !== undefined) dbUpdates.year = updates.year;
          if (updates.bio !== undefined) dbUpdates.bio = updates.bio;
          if (updates.avatar !== undefined) dbUpdates.avatar_url = updates.avatar;
          if (updates.skillsWanted !== undefined) dbUpdates.skills_wanted = updates.skillsWanted;

          const { error: updateError } = await supabase
            .from('profiles')
            .update(dbUpdates)
            .eq('id', activeUserId);

          if (updateError) {
            console.warn('[TimeTrade] Remote profile update failed:', updateError.message);
            showToast('Failed to save profile changes to database', 'error');
            return;
          }

          // Keep user metadata in sync
          await supabase.auth.updateUser({
            data: {
              ...(updates.name ? { full_name: updates.name } : {}),
              ...(updates.college ? { college: updates.college } : {}),
              ...(updates.course ? { course: updates.course } : {}),
              ...(updates.year ? { year: updates.year } : {}),
            },
          }).catch(() => {});
        } catch (err) {
          console.warn('[TimeTrade] Remote profile update failed:', err);
          showToast('Failed to save profile changes', 'error');
          return;
        }
      }

      showToast('Profile updated successfully!');
    },
    [user, authSession, showToast]
  );

  // Refresh profile from Supabase
  const refreshProfile = useCallback(async () => {
    if (isSupabaseConfigured && supabase) {
      try {
        const { data: { session } } = await supabase.auth.getSession();
        if (session?.user) {
          return await syncSupabaseProfile(session.user);
        }
      } catch (err) {
        console.warn('[TimeTrade] refreshProfile error:', err);
      }
    }
    return user;
  }, [syncSupabaseProfile, user]);

  // ---- Skills Actions ----
  const addSkill = useCallback(
    async (newSkillData) => {
      if (!user) {
        showToast('Please sign in to offer a skill.', 'warning');
        return null;
      }

      const hasEvidence = Boolean(newSkillData.verificationEvidence || newSkillData.portfolioUrl || newSkillData.certificateUrl);
      const newSkill = {
        id: `s${Date.now()}`,
        title: newSkillData.title,
        description: newSkillData.description,
        category: newSkillData.category || 'Programming',
        creditsPerHour: 1,
        providerId: user.id,
        image: newSkillData.image || 'https://picsum.photos/id/1/600/400',
        rating: 5.0,
        reviewCount: 0,
        verified: false, // Verification requires authorized review
        verificationStatus: hasEvidence ? 'pending_review' : 'self-declared',
        verificationEvidence: newSkillData.verificationEvidence || newSkillData.portfolioUrl || newSkillData.certificateUrl || '',
        certificateFilePath: newSkillData.certificateFilePath || null,
        certificateUrl: newSkillData.certificateUrl || null,
        portfolioUrl: newSkillData.portfolioUrl || '',
        experienceNotes: newSkillData.experienceNotes || '',
        verificationNote: hasEvidence ? 'Evidence submitted (Awaiting Moderator Review)' : 'Self-declared by student',
        tags: newSkillData.tags || [newSkillData.category || 'Student Skill'],
        availability: newSkillData.availability || 'Flexible',
        createdAt: new Date().toISOString().split('T')[0],
      };

      setSkillsList((prev) => [newSkill, ...prev]);
      setUser((prev) => ({
        ...prev,
        skillsOffered: [...(prev.skillsOffered || []), newSkill.id],
      }));

      // Remote Supabase persistence if connected
      if (isSupabaseConfigured && supabase && authSession) {
        try {
          await supabase.from('skills').insert({
            id: newSkill.id,
            title: newSkill.title,
            description: newSkill.description,
            category: newSkill.category,
            credits_per_hour: 1,
            tags: newSkill.tags,
            availability: newSkill.availability,
            image_url: newSkill.image,
          });

          await supabase.from('teacher_skills').insert({
            teacher_id: user.id,
            skill_id: newSkill.id,
            status: newSkill.verificationStatus,
            evidence_url: newSkill.verificationEvidence,
            certificate_file_path: newSkill.certificateFilePath,
            certificate_url: newSkill.certificateUrl,
            portfolio_url: newSkill.portfolioUrl,
            experience_notes: newSkill.experienceNotes,
          });
        } catch (err) {
          console.warn('[TimeTrade] Remote skill insert error:', err);
        }
      }

      showToast('New skill successfully listed!');
      return newSkill;
    },
    [user, authSession, showToast]
  );

  const updateSkillVerification = useCallback(
    async (skillId, evidenceUrl, portfolioUrl = '', experienceNotes = '', certificateFilePath = null) => {
      setSkillsList((prev) =>
        prev.map((skill) => {
          if (skill.id === skillId) {
            return {
              ...skill,
              verificationEvidence: evidenceUrl || skill.verificationEvidence,
              certificateUrl: evidenceUrl || skill.certificateUrl,
              certificateFilePath: certificateFilePath || skill.certificateFilePath,
              portfolioUrl: portfolioUrl || skill.portfolioUrl,
              experienceNotes: experienceNotes || skill.experienceNotes,
              verified: false,
              verificationStatus: 'pending_review',
              verificationNote: 'Evidence submitted — Under review by moderator',
              // Invalidate previous AI analysis because evidence file/link changed
              aiAnalysis: null,
              aiAnalysisStatus: 'not_analyzed',
            };
          }
          return skill;
        })
      );

      if (isSupabaseConfigured && supabase && authSession && user) {
        try {
          await supabase
            .from('teacher_skills')
            .update({
              status: 'pending_review',
              evidence_url: evidenceUrl,
              certificate_url: evidenceUrl,
              certificate_file_path: certificateFilePath,
              portfolio_url: portfolioUrl,
              experience_notes: experienceNotes,
              ai_analysis: null,
              ai_analysis_status: 'not_analyzed',
              ai_analyzed_at: null,
            })
            .match({ teacher_id: user.id, skill_id: skillId });
        } catch (err) {
          console.warn('[TimeTrade] Skill verification update error:', err);
        }
      }

      showToast('Evidence submitted for moderator review.');
    },
    [authSession, user, showToast]
  );

  // AI Certificate Relevance Analysis Action (Invokes Supabase Edge Function)
  const analyzeCertificate = useCallback(
    async ({ skillId, skillTitle, skillCategory, certificateFilePath, certificateUrl }) => {
      // Set status to analyzing in state
      setSkillsList((prev) =>
        prev.map((s) => (s.id === skillId ? { ...s, aiAnalysisStatus: 'analyzing' } : s))
      );

      if (isSupabaseConfigured && supabase && authSession) {
        try {
          const { data, error } = await supabase.functions.invoke('analyze-certificate', {
            body: {
              skillId,
              skillTitle,
              skillCategory,
              certificateFilePath,
              certificateUrl,
            },
          });

          let result = data;
          if (error) {
            // Attempt to parse json error from function response context
            try {
              if (error.context && typeof error.context.json === 'function') {
                result = await error.context.json();
              }
            } catch {
              result = { status: 'failed', error: error.message || 'Edge Function execution failed' };
            }
            if (!result) {
              result = { status: 'failed', error: error.message || 'Edge Function execution failed' };
            }
          }

          if (result) {
            const finalStatus = result.match_verdict || result.status || (result.error ? 'failed' : 'not_analyzed');
            setSkillsList((prev) =>
              prev.map((s) =>
                s.id === skillId
                  ? {
                      ...s,
                      aiAnalysis: result,
                      aiAnalysisStatus: finalStatus,
                    }
                  : s
              )
            );

            if (result.match_verdict) {
              const label =
                result.match_verdict === 'ai_matched'
                  ? 'AI Topical Match Confirmed'
                  : result.match_verdict === 'needs_review'
                  ? 'AI Verdict: Needs Review'
                  : 'AI Verdict: Topics Unmatched';
              showToast(label);
            } else if (result.error && result.error !== 'GEMINI_API_KEY_NOT_CONFIGURED' && result.error !== 'OPENAI_API_KEY_NOT_CONFIGURED') {
              showToast(result.error, 'error');
            }
            return result;
          }
        } catch (err) {
          console.error('[TimeTrade] Edge Function invoke failed:', err);
          const errorPayload = {
            status: 'failed',
            error: err.message || 'Edge Function request failed',
            skillId,
          };
          setSkillsList((prev) =>
            prev.map((s) => (s.id === skillId ? { ...s, aiAnalysis: errorPayload, aiAnalysisStatus: 'failed' } : s))
          );
          showToast(err.message || 'Failed to trigger AI Analysis', 'error');
          return errorPayload;
        }
      }

      const offlinePayload = {
        status: 'unconfigured',
        error: 'GEMINI_API_KEY_NOT_CONFIGURED',
        message: 'Google Gemini API key must be configured in Supabase Edge Function secrets.',
        skillId,
      };
      setSkillsList((prev) =>
        prev.map((s) => (s.id === skillId ? { ...s, aiAnalysis: offlinePayload, aiAnalysisStatus: 'unconfigured' } : s))
      );
      return offlinePayload;
    },
    [authSession, showToast]
  );

  // Reviewer / Moderator Action
  const reviewTeacherSkill = useCallback(
    (skillId, newStatus, reviewNote = '') => {
      const isVerified = newStatus === 'verified';
      setSkillsList((prev) =>
        prev.map((skill) => {
          if (skill.id === skillId) {
            return {
              ...skill,
              verified: isVerified,
              verificationStatus: newStatus,
              verificationNote:
                reviewNote ||
                (isVerified
                  ? 'Verified by Campus Moderator'
                  : newStatus === 'rejected'
                  ? 'Submission rejected by reviewer'
                  : newStatus === 'needs_revision'
                  ? 'Changes requested by reviewer'
                  : 'Self-declared by student'),
            };
          }
          return skill;
        })
      );
      showToast(`Skill status updated to ${newStatus}`);
    },
    [showToast]
  );

  const toggleSkillVerificationAdmin = useCallback(
    (skillId) => {
      setSkillsList((prev) =>
        prev.map((skill) => {
          if (skill.id === skillId) {
            const willBeVerified = !skill.verified;
            return {
              ...skill,
              verified: willBeVerified,
              verificationStatus: willBeVerified ? 'verified' : 'self-declared',
              verificationNote: willBeVerified
                ? 'Verified by Admin Reviewer'
                : 'Self-declared by student',
            };
          }
          return skill;
        })
      );
      showToast('Verification toggled (Moderation Action)');
    },
    [showToast]
  );

  // ---- Exchange Actions ----

  // Request Exchange with Multiple Preferred Slots & 24h Expiry
  const requestExchange = useCallback(
    async (skillId, providerId, duration = 1, message = '', preferredSlots = []) => {
      if (!user) {
        showToast('Please sign in to request an exchange.', 'warning');
        return false;
      }

      const cost = duration || 1;
      if (user.credits < cost) {
        showToast(`Insufficient Time Credits! You need ${cost} credit(s) but currently have ${user.credits}.`, 'error');
        return false;
      }

      if (!preferredSlots || preferredSlots.length === 0) {
        showToast('Please provide at least one preferred time slot.', 'error');
        return false;
      }

      const expiresAt = new Date(Date.now() + 24 * 60 * 60 * 1000).toISOString();
      const newExchange = {
        id: `e${Date.now()}`,
        skillId,
        requesterId: user.id,
        providerId,
        status: 'pending',
        duration: cost,
        requestedAt: new Date().toISOString().split('T')[0],
        expiresAt,
        completedAt: null,
        message: message || '',
        preferredSlots,
        confirmedSlot: null,
      };

      setExchanges((prev) => [newExchange, ...prev]);

      if (isSupabaseConfigured && supabase && authSession) {
        try {
          await supabase.from('exchanges').insert({
            id: newExchange.id,
            skill_id: skillId,
            requester_id: user.id,
            provider_id: providerId,
            status: 'pending',
            duration: cost,
            message: message || '',
            preferred_slots: preferredSlots,
            expires_at: expiresAt,
          });
        } catch (err) {
          console.warn('[TimeTrade] Remote exchange insert error:', err);
        }
      }

      showToast('Exchange requested! Teacher has 24 hours to confirm a time slot.');
      return true;
    },
    [user, authSession, showToast]
  );

  // Accept Exchange with Teacher-Confirmed Slot & Overlap Protection
  const acceptExchange = useCallback(
    async (exchangeId, selectedSlot) => {
      if (!selectedSlot) {
        showToast('Please select a compatible slot to confirm schedule.', 'error');
        return false;
      }

      const targetExchange = exchanges.find((e) => e.id === exchangeId);
      if (!targetExchange) {
        showToast('Exchange record not found.', 'error');
        return false;
      }

      if (targetExchange.status !== 'pending') {
        showToast(`Cannot accept: Exchange is already ${targetExchange.status}.`, 'error');
        return false;
      }

      // Check 24-hour expiration
      if (targetExchange.expiresAt && new Date(targetExchange.expiresAt).getTime() <= Date.now()) {
        showToast('This exchange request has expired after 24 hours of inactivity.', 'error');
        setExchanges((prev) => prev.map((e) => (e.id === exchangeId ? { ...e, status: 'expired' } : e)));
        return false;
      }

      // Check for overlapping confirmed sessions for teacher/learner
      const hasConflict = exchanges.some((e) => {
        if (e.id === exchangeId) return false;
        if (e.status !== 'accepted' && e.status !== 'scheduled') return false;
        if (e.providerId !== user?.id && e.requesterId !== user?.id) return false;
        return (
          e.confirmedSlot?.date === selectedSlot.date &&
          (e.confirmedSlot?.startTime === selectedSlot.startTime ||
           (e.confirmedSlot?.endTime && selectedSlot.startTime < e.confirmedSlot.endTime && selectedSlot.endTime > e.confirmedSlot.startTime))
        );
      });

      if (hasConflict) {
        showToast(
          `Schedule conflict: You already have a confirmed session on ${selectedSlot.date} at ${selectedSlot.startTime}.`,
          'error'
        );
        return false;
      }

      // Supabase RPC if configured
      if (isSupabaseConfigured && supabase && authSession) {
        try {
          const { error } = await supabase.rpc('accept_exchange_with_slot', {
            p_exchange_id: exchangeId,
            p_selected_slot: selectedSlot,
          });
          if (error) {
            console.warn('[TimeTrade] RPC accept_exchange_with_slot error:', error);
          }
        } catch (rpcErr) {
          console.warn('[TimeTrade] RPC call fallback:', rpcErr);
        }
      }

      setExchanges((prev) =>
        prev.map((e) =>
          e.id === exchangeId
            ? { ...e, status: 'accepted', confirmedSlot: selectedSlot }
            : e
        )
      );

      // Create live session record with rich scheduling details
      const skill = skillsList.find((s) => s.id === targetExchange.skillId);
      const formattedSchedule = selectedSlot.endTime
        ? `${selectedSlot.date} • ${selectedSlot.startTime} – ${selectedSlot.endTime} (${selectedSlot.timezone || 'Local'})`
        : `${selectedSlot.date} at ${selectedSlot.startTime}`;

      const newSession = {
        id: `sess_${Date.now()}`,
        exchangeId,
        roomId: `room-${exchangeId}`,
        teacherId: targetExchange.providerId,
        studentId: targetExchange.requesterId,
        skillId: targetExchange.skillId,
        status: 'scheduled',
        title: `${skill?.title || 'Skill Tutoring'} — Live Session`,
        duration: targetExchange.duration,
        scheduledAt: formattedSchedule,
        startedAt: null,
        endedAt: null,
      };

      setSessions((prev) => {
        const exists = prev.some((s) => s.exchangeId === exchangeId);
        return exists ? prev : [newSession, ...prev];
      });

      showToast(`Class schedule confirmed for ${formattedSchedule}!`);
      return true;
    },
    [exchanges, skillsList, user?.id, authSession, showToast]
  );

  const rejectExchange = useCallback(
    async (exchangeId) => {
      const ex = exchanges.find((e) => e.id === exchangeId);
      if (!ex) return;
      if (ex.status !== 'pending') {
        showToast(`Cannot decline: Exchange is already ${ex.status}.`, 'error');
        return;
      }

      setExchanges((prev) =>
        prev.map((e) => (e.id === exchangeId ? { ...e, status: 'rejected' } : e))
      );

      if (isSupabaseConfigured && supabase && authSession) {
        try {
          await supabase
            .from('exchanges')
            .update({ status: 'rejected' })
            .eq('id', exchangeId);
        } catch (err) {
          console.warn('[TimeTrade] Reject exchange error:', err);
        }
      }

      showToast('Exchange declined.');
    },
    [exchanges, authSession, showToast]
  );

  const cancelExchange = useCallback(
    async (exchangeId) => {
      const ex = exchanges.find((e) => e.id === exchangeId);
      if (!ex) return;
      if (ex.status !== 'pending') {
        showToast(`Cannot cancel: Exchange is already ${ex.status}.`, 'error');
        return;
      }

      setExchanges((prev) =>
        prev.map((e) => (e.id === exchangeId ? { ...e, status: 'cancelled' } : e))
      );

      if (isSupabaseConfigured && supabase && authSession) {
        try {
          await supabase
            .from('exchanges')
            .update({ status: 'cancelled' })
            .eq('id', exchangeId);
        } catch (err) {
          console.warn('[TimeTrade] Cancel exchange error:', err);
        }
      }

      showToast('Exchange request cancelled.');
    },
    [exchanges, authSession, showToast]
  );

  // Complete Exchange & Transfer Credits
  const completeExchange = useCallback(
    async (exchangeId) => {
      const exchange = exchanges.find((e) => e.id === exchangeId);
      if (!exchange) {
        showToast('Exchange record not found.', 'error');
        return false;
      }

      if (exchange.status === 'completed') {
        showToast('This exchange has already been completed.', 'warning');
        return false;
      }

      if (exchange.status !== 'accepted') {
        showToast(`Exchange must be accepted before completing. Current status: ${exchange.status}`, 'error');
        return false;
      }

      const duration = exchange.duration || 1;
      const today = new Date().toISOString().split('T')[0];
      const skill = skillsList.find((s) => s.id === exchange.skillId);
      const skillTitle = skill?.title || 'Skill Session';

      if (isSupabaseConfigured && supabase && authSession) {
        try {
          const { data, error } = await supabase.rpc('complete_exchange_and_transfer_credits', {
            p_exchange_id: exchangeId,
          });

          if (error) {
            console.error('[TimeTrade] Database transaction error:', error);
            showToast(error.message || 'Transaction failed on database', 'error');
            return false;
          }

          if (data?.success && user) {
            const isCallerProvider = exchange.providerId === user.id;
            const newBal = isCallerProvider ? data.provider_balance : data.requester_balance;
            setUser((prev) => ({
              ...prev,
              credits: newBal,
              hoursHelped: isCallerProvider ? prev.hoursHelped + duration : prev.hoursHelped,
              hoursLearned: !isCallerProvider ? prev.hoursLearned + duration : prev.hoursLearned,
            }));
          }
        } catch (dbErr) {
          console.warn('[TimeTrade] RPC execution fallback:', dbErr);
        }
      }

      setExchanges((prev) =>
        prev.map((e) => (e.id === exchangeId ? { ...e, status: 'completed', completedAt: today } : e))
      );

      const providerTx = {
        id: `tx_${Date.now()}_prov`,
        userId: exchange.providerId,
        exchangeId,
        amount: duration,
        type: 'teaching_reward',
        balanceAfter: (getStudent(exchange.providerId)?.credits || 0) + duration,
        description: `Earned ${duration} Time Credit(s): Taught "${skillTitle}"`,
        date: today,
      };

      const requesterTx = {
        id: `tx_${Date.now()}_req`,
        userId: exchange.requesterId,
        exchangeId,
        amount: -duration,
        type: 'learning_cost',
        balanceAfter: Math.max(0, (getStudent(exchange.requesterId)?.credits || 0) - duration),
        description: `Spent ${duration} Time Credit(s): Learned "${skillTitle}"`,
        date: today,
      };

      setTransactions((prev) => [providerTx, requesterTx, ...prev]);

      if (user) {
        const isProvider = exchange.providerId === user.id;
        const isRequester = exchange.requesterId === user.id;

        if (isProvider) {
          setUser((prev) => ({
            ...prev,
            credits: prev.credits + duration,
            hoursHelped: (prev.hoursHelped || 0) + duration,
            totalExchanges: (prev.totalExchanges || 0) + 1,
          }));
        } else if (isRequester) {
          setUser((prev) => ({
            ...prev,
            credits: Math.max(0, prev.credits - duration),
            hoursLearned: (prev.hoursLearned || 0) + duration,
            totalExchanges: (prev.totalExchanges || 0) + 1,
          }));
        }
      }

      setStudentsList((prev) =>
        prev.map((s) => {
          if (s.id === exchange.providerId) {
            return {
              ...s,
              credits: s.credits + duration,
              hoursHelped: (s.hoursHelped || 0) + duration,
              totalExchanges: (s.totalExchanges || 0) + 1,
            };
          }
          if (s.id === exchange.requesterId) {
            return {
              ...s,
              credits: Math.max(0, s.credits - duration),
              hoursLearned: (s.hoursLearned || 0) + duration,
              totalExchanges: (s.totalExchanges || 0) + 1,
            };
          }
          return s;
        })
      );

      setSessions((prev) =>
        prev.map((s) => (s.exchangeId === exchangeId ? { ...s, status: 'ended', endedAt: today } : s))
      );

      showToast('Exchange marked completed! Time credits transferred successfully.');
      return true;
    },
    [exchanges, skillsList, user, authSession, getStudent, showToast]
  );

  // ---- Teaching Sessions Actions ----
  const createTeachingSession = useCallback(
    (exchangeId) => {
      const exchange = exchanges.find((e) => e.id === exchangeId);
      if (!exchange) return null;
      const skill = skillsList.find((s) => s.id === exchange.skillId);

      const roomId = `room-${exchangeId}`;
      const newSession = {
        id: `sess_${Date.now()}`,
        exchangeId,
        roomId,
        teacherId: exchange.providerId,
        studentId: exchange.requesterId,
        skillId: exchange.skillId,
        status: 'scheduled',
        title: `${skill?.title || 'Skill Tutoring'} — Live Session`,
        duration: exchange.duration,
        scheduledAt: exchange.confirmedSlot ? `${exchange.confirmedSlot.date} at ${exchange.confirmedSlot.startTime}` : 'Ready to join',
        startedAt: new Date().toISOString(),
        endedAt: null,
      };

      setSessions((prev) => [newSession, ...prev.filter((s) => s.exchangeId !== exchangeId)]);
      return newSession;
    },
    [exchanges, skillsList]
  );

  const getSessionByRoomId = useCallback(
    (roomId) => sessions.find((s) => s.roomId === roomId),
    [sessions]
  );

  const updateSessionStatus = useCallback((sessionId, status) => {
    setSessions((prev) =>
      prev.map((s) => (s.id === sessionId ? { ...s, status } : s))
    );
  }, []);

  // ---- Session Chat Actions ----
  const sendSessionMessage = useCallback(
    (sessionId, content) => {
      if (!content || !content.trim() || !user) return;

      const newMessage = {
        id: `msg_${Date.now()}_${Math.random().toString(36).substring(2, 7)}`,
        sessionId,
        senderId: user.id,
        senderName: user.name,
        senderAvatar: user.avatar,
        content: content.trim(),
        createdAt: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }),
      };

      setSessionMessages((prev) => [...prev, newMessage]);

      try {
        const channel = new BroadcastChannel(`timetrade_chat_${sessionId}`);
        channel.postMessage({ type: 'NEW_MESSAGE', message: newMessage });
        channel.close();
      } catch {
        /* BroadcastChannel fallback */
      }
    },
    [user]
  );

  const getSessionMessages = useCallback(
    (sessionId) => sessionMessages.filter((m) => m.sessionId === sessionId),
    [sessionMessages]
  );

  // ---- Reviews & Ratings Actions ----
  const addReview = useCallback(
    (skillId, rating, comment) => {
      if (!user) return;
      const newReview = {
        id: `r${Date.now()}`,
        skillId,
        reviewerId: user.id,
        rating,
        comment,
        createdAt: new Date().toISOString().split('T')[0],
      };
      setReviews((prev) => [newReview, ...prev]);

      setSkillsList((prev) =>
        prev.map((s) => {
          if (s.id === skillId) {
            const currentReviews = reviews.filter((r) => r.skillId === skillId);
            const totalRating = currentReviews.reduce((sum, r) => sum + r.rating, 0) + rating;
            const count = currentReviews.length + 1;
            const newAvg = (totalRating / count).toFixed(1);
            return {
              ...s,
              rating: parseFloat(newAvg),
              reviewCount: count,
            };
          }
          return s;
        })
      );

      showToast('Review submitted successfully!');
    },
    [user, reviews, showToast]
  );

  const getReviewsForSkill = useCallback(
    (skillId) => reviews.filter((r) => r.skillId === skillId),
    [reviews]
  );

  const hasReviewed = useCallback(
    (skillId) => {
      if (!user) return false;
      return reviews.some((r) => r.skillId === skillId && r.reviewerId === user.id);
    },
    [reviews, user]
  );

  // ---- Report Actions ----
  const submitReport = useCallback(
    (targetType, targetId, category, description) => {
      if (!user) return;
      const newReport = {
        id: `rpt${Date.now()}`,
        targetType,
        targetId,
        reporterId: user.id,
        category,
        description,
        status: 'submitted',
        createdAt: new Date().toISOString().split('T')[0],
      };
      setReports((prev) => [newReport, ...prev]);
      showToast('Report submitted for moderator review.');
    },
    [user, showToast]
  );

  const updateReportStatus = useCallback(
    (reportId, newStatus) => {
      setReports((prev) =>
        prev.map((r) => (r.id === reportId ? { ...r, status: newStatus } : r))
      );
      showToast(`Report updated to ${newStatus}`);
    },
    [showToast]
  );

  const value = {
    // Auth & Identity
    user,
    authSession,
    authMode,
    isAuthLoading,
    isSupabaseConfigured,
    demoUsers: defaultStudents,
    students: studentsList,
    getStudent,
    signInWithEmail,
    signUpWithEmail,
    signInWithGoogle,
    signOut,
    enableDevDemo,
    switchDemoUser,

    // Guided Onboarding & Profile
    completeOnboarding,
    uploadCertificate,
    updateProfile,
    refreshProfile,

    // Catalogue & Categories
    skills: skillsList,
    categories,
    categoryDefinitions,
    addSkill,
    updateSkillVerification,
    analyzeCertificate,
    reviewTeacherSkill,
    toggleSkillVerificationAdmin,

    // Exchanges & Credit Ledger
    exchanges,
    transactions,
    requestExchange,
    acceptExchange,
    rejectExchange,
    cancelExchange,
    completeExchange,
    checkAndExpireExchanges,

    // Live Teaching & Real-time Chat
    sessions,
    createTeachingSession,
    getSessionByRoomId,
    updateSessionStatus,
    sessionMessages,
    sendSessionMessage,
    getSessionMessages,

    // Reviews & Trust
    reviews,
    addReview,
    getReviewsForSkill,
    hasReviewed,
    reports,
    submitReport,
    updateReportStatus,

    // UI Feedback
    toast,
    showToast,
  };

  return <AppContext.Provider value={value}>{children}</AppContext.Provider>;
}

export function useApp() {
  const ctx = useContext(AppContext);
  if (!ctx) throw new Error('useApp must be used within AppProvider');
  return ctx;
}
