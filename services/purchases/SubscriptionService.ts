import { Platform } from 'react-native';
import Purchases, { PurchasesOffering, PurchasesPackage } from 'react-native-purchases';

const REVENUECAT_API_KEY = 'appl_saNuycvMwagjEzPVlLauPGfoQJA';

export type EntitlementType = 'pro' | 'elite';

export class SubscriptionService {
  private static isInitialized = false;

  static async initialize(userId?: string) {
    if (this.isInitialized) return;

    try {
      Purchases.setLogLevel(Purchases.LOG_LEVEL.DEBUG);
      Purchases.configure({
        apiKey: REVENUECAT_API_KEY,
        appUserID: userId,
      });
      this.isInitialized = true;
      console.log('✅ RevenueCat initialized');
    } catch (error) {
      console.error('❌ Error initializing RevenueCat:', error);
    }
  }

  static addCustomerInfoUpdateListener(callback: (customerInfo: any) => void) {
    return Purchases.addCustomerInfoUpdateListener(callback);
  }

  static async identify(userId: string) {
    try {
      await Purchases.logIn(userId);
    } catch (error) {
      console.error('❌ Error identifying user in RevenueCat:', error);
    }
  }

  static async logout() {
    try {
      await Purchases.logOut();
    } catch (error) {
      console.error('❌ Error logging out from RevenueCat:', error);
    }
  }

  static async getOfferings(): Promise<PurchasesOffering | null> {
    try {
      const offerings = await Purchases.getOfferings();
      if (offerings.current !== null) {
        return offerings.current;
      }
      return null;
    } catch (error) {
      console.error('❌ Error fetching offerings:', error);
      return null;
    }
  }

  static async purchasePackage(pkg: PurchasesPackage) {
    try {
      const { customerInfo } = await Purchases.purchasePackage(pkg);
      return customerInfo;
    } catch (error: any) {
      if (!error.userCancelled) {
        console.error('❌ Error purchasing package:', error);
        throw error;
      }
      return null;
    }
  }

  static async restorePurchases() {
    try {
      const customerInfo = await Purchases.restorePurchases();
      return customerInfo;
    } catch (error) {
      console.error('❌ Error restoring purchases:', error);
      return null;
    }
  }

  static async getCustomerInfo() {
    try {
      return await Purchases.getCustomerInfo();
    } catch (error) {
      console.error('❌ Error getting customer info:', error);
      return null;
    }
  }

  static parseCustomerInfo(customerInfo: any): { entitlements: EntitlementType[], billingCycle: 'monthly' | 'yearly' | null, expirationDate: string | null } {
    console.log('DEBUG: Parsing CustomerInfo:', JSON.stringify(customerInfo.entitlements.active, null, 2));
    const active: EntitlementType[] = [];
    let billingCycle: 'monthly' | 'yearly' | null = null;
    let expirationDate: string | null = null;

    // Check for Elite first (Priority)
    const activeKeys = Object.keys(customerInfo.entitlements.active);
    const eliteKey = activeKeys.find(k => k.toLowerCase() === 'elite' || k.toLowerCase() === 'scope elite');
    const proKey = activeKeys.find(k => k.toLowerCase() === 'pro' || k.toLowerCase() === 'scope pro');

    const eliteEnt = eliteKey ? customerInfo.entitlements.active[eliteKey] : null;
    const proEnt = proKey ? customerInfo.entitlements.active[proKey] : null;

    if (eliteEnt) {
      active.push('elite');
      billingCycle = eliteEnt.productIdentifier.includes('annual') || eliteEnt.productIdentifier.includes('yearly') ? 'yearly' : 'monthly';
      expirationDate = eliteEnt.expirationDate;
      console.log('DEBUG: Found active Elite entitlement:', eliteKey);
    } else if (proEnt) {
      active.push('pro');
      billingCycle = proEnt.productIdentifier.includes('annual') || proEnt.productIdentifier.includes('yearly') ? 'yearly' : 'monthly';
      expirationDate = proEnt.expirationDate;
      console.log('DEBUG: Found active Pro entitlement:', proKey);
    } else {
      console.log('DEBUG: No active pro/elite entitlements found in:', activeKeys);
    }

    return { entitlements: active, billingCycle, expirationDate };
  }

  static async checkEntitlements(): Promise<{ entitlements: EntitlementType[], billingCycle: 'monthly' | 'yearly' | null, expirationDate: string | null }> {
    try {
      const customerInfo = await Purchases.getCustomerInfo();
      return this.parseCustomerInfo(customerInfo);
    } catch (error) {
      console.error('❌ Error checking entitlements:', error);
      return { entitlements: [], billingCycle: null, expirationDate: null };
    }
  }
}
