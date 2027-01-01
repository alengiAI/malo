import { toast } from 'sonner-native';

import { AuthForm } from '@/components/auth-form';
import { goBack, Sheet } from '@/components/sheet';
import { Loading, Txt } from '@/components/ui';
import { useProfile } from '@/hooks/queries';
import { strings } from '@/strings/en';

/** For someone who is signed in but no longer knows their password. */
export default function ResetPasswordScreen() {
  const { data } = useProfile();
  if (!data) {
    return (
      <Sheet title={strings.signIn.titles.reset}>
        <Loading />
      </Sheet>
    );
  }
  return (
    <AuthForm
      ownPhone={data.phone}
      onDone={() => {
        toast(strings.profile.passwordChanged);
        goBack();
      }}
    >
      {({ title, body, content }) => (
        <Sheet title={title}>
          {body && <Txt className="text-text-muted">{body}</Txt>}
          {content}
        </Sheet>
      )}
    </AuthForm>
  );
}
