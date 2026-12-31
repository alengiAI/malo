import { Alert, Linking } from 'react-native';
import { toast } from 'sonner-native';

import type { Contact } from '@/data/types';
import { strings } from '@/strings/en';

const t = strings.listing;

/** Looks the number up first, so it is only fetched when someone really wants to talk. */
export async function openContact(
  method: 'whatsapp' | 'call',
  find: () => Promise<Contact>,
  { message, missing }: { message: string; missing: string },
) {
  try {
    const { phone } = await find();
    if (!phone) return Alert.alert(missing);
    const digits = phone.replace(/\D/g, '');
    await Linking.openURL(
      method === 'call'
        ? `tel:+${digits}`
        : `https://wa.me/${digits}?text=${encodeURIComponent(message)}`,
    );
  } catch {
    Alert.alert(strings.common.errorTitle, t.contactFailed);
  }
}

export function askReport(send: (category: string) => Promise<void>) {
  // Android shows at most three buttons; tapping outside closes the dialog there.
  Alert.alert(
    t.reportTitle,
    undefined,
    Object.entries(t.reportOptions).map(([category, text]) => ({
      text,
      onPress: async () => {
        try {
          await send(category);
          toast(t.reported);
        } catch {
          Alert.alert(strings.common.errorTitle, strings.common.errorBody);
        }
      },
    })),
    { cancelable: true },
  );
}
