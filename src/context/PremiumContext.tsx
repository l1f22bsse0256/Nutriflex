import React, {
  createContext,
  useCallback,
  useContext,
  useMemo,
  useState,
  type ReactNode,
} from 'react';
import {
  getSubscriptionStatus,
  type SubscriptionInfo,
  type SubscriptionTransaction,
} from '../services/api';
import { getToken, loadToken } from '../services/authStorage';
import {
  FREE_CHAT_DAILY_LIMIT,
  hasPremiumAccess,
  type PremiumFeatureId,
} from '../data/premiumPlans';

type ChatUsage = { used: number; limit: number | null };

interface PremiumContextValue {
  loading: boolean;
  isPremium: boolean;
  subscription: SubscriptionInfo | null;
  transactions: SubscriptionTransaction[];
  chatUsage: ChatUsage;
  refreshPremium: () => Promise<void>;
  canAccess: (featureId: PremiumFeatureId) => boolean;
}

const PremiumContext = createContext<PremiumContextValue | null>(null);

export function PremiumProvider({ children }: { children: ReactNode }) {
  const [loading, setLoading] = useState(true);
  const [subscription, setSubscription] = useState<SubscriptionInfo | null>(null);
  const [transactions, setTransactions] = useState<SubscriptionTransaction[]>([]);
  const [chatUsage, setChatUsage] = useState<ChatUsage>({ used: 0, limit: FREE_CHAT_DAILY_LIMIT });

  const refreshPremium = useCallback(async () => {
    await loadToken();
    if (!getToken()) {
      setSubscription(null);
      setTransactions([]);
      setChatUsage({ used: 0, limit: FREE_CHAT_DAILY_LIMIT });
      setLoading(false);
      return;
    }
    setLoading(true);
    try {
      const data = await getSubscriptionStatus();
      setSubscription(data.subscription);
      setTransactions(data.transactions || []);
      setChatUsage(
        data.chatUsage || { used: 0, limit: data.subscription.isPremium ? null : FREE_CHAT_DAILY_LIMIT },
      );
    } catch {
      setSubscription(null);
      setTransactions([]);
    } finally {
      setLoading(false);
    }
  }, []);

  React.useEffect(() => {
    void refreshPremium();
  }, [refreshPremium]);

  const isPremium = Boolean(
    subscription?.isPremium ?? (subscription?.active && subscription?.plan === 'premium'),
  );

  const value = useMemo(
    () => ({
      loading,
      isPremium,
      subscription,
      transactions,
      chatUsage,
      refreshPremium,
      canAccess: (featureId: PremiumFeatureId) => hasPremiumAccess(isPremium, featureId),
    }),
    [loading, isPremium, subscription, transactions, chatUsage, refreshPremium],
  );

  return <PremiumContext.Provider value={value}>{children}</PremiumContext.Provider>;
}

export function usePremium() {
  const ctx = useContext(PremiumContext);
  if (!ctx) throw new Error('usePremium must be used within PremiumProvider');
  return ctx;
}
