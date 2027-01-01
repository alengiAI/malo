import { Image } from 'expo-image';
import { router } from 'expo-router';
import { useState, type ReactNode } from 'react';
import { ActivityIndicator, View } from 'react-native';
import Animated, { FadeInRight } from 'react-native-reanimated';
import { toast } from 'sonner-native';

import { Icon } from '@/components/icon';
import { PlaceSelect } from '@/components/place-select';
import { PressableScale } from '@/components/pressable-scale';
import { Sheet } from '@/components/sheet';
import { TypeTiles } from '@/components/type-tiles';
import {
  Button,
  ErrorMessage,
  Field,
  IconButton,
  Loading,
  Segmented,
  Stepper,
  Txt,
} from '@/components/ui';
import { useAuth } from '@/context/auth';
import { api } from '@/data/api';
import type { SwapHome, SwapHomeInput } from '@/data/types';
import { useAction, useMySwapHome, usePlaces } from '@/hooks/queries';
import { pickPhotos } from '@/lib/photos';
import { strings } from '@/strings/en';
import { useTheme } from '@/theme/theme';

const t = strings.swap.form;
const MAX_PHOTOS = 8;
/** The database takes no more than this. */
const MAX_WANTED = 12;

/** Area and type start empty, so nobody lists a home with a guess they did not make. */
type Draft = Omit<SwapHomeInput, 'area' | 'propertyType'> & {
  area: string | null;
  propertyType: string | null;
};

const empty: Draft = {
  area: null,
  propertyType: null,
  landmark: null,
  bedrooms: 2,
  bathrooms: 1,
  description: '',
  tenure: 'tenant',
  monthlyRent: null,
  photos: [],
  wantedAreas: [],
  minBedrooms: 0,
};

const Group = ({
  title,
  note,
  children,
}: {
  title: string;
  note?: string;
  children: ReactNode;
}) => (
  <View className="gap-md">
    <View className="gap-[2px]">
      <Txt variant="subtitle">{title}</Txt>
      {note && <Txt variant="muted">{note}</Txt>}
    </View>
    {children}
  </View>
);

type StepProps = {
  draft: Draft;
  change: (values: Partial<Draft>) => void;
  photoPicker: { add: () => void; busy: boolean; failed: boolean };
};

function HomeStep({ draft, change }: StepProps) {
  return (
    <>
      <Group title={t.area}>
        <PlaceSelect
          selected={draft.area ? [draft.area] : []}
          onPress={(area) =>
            change({ area, wantedAreas: draft.wantedAreas.filter((id) => id !== area) })
          }
        />
      </Group>
      <Group title={t.type}>
        <TypeTiles
          value={draft.propertyType}
          onPress={(propertyType) => change({ propertyType })}
        />
      </Group>
    </>
  );
}

function DetailsStep({ draft, change }: StepProps) {
  return (
    <>
      <Stepper
        label={t.bedrooms}
        value={draft.bedrooms}
        min={0}
        max={20}
        onChange={(bedrooms) => change({ bedrooms })}
        fewer={t.fewer(t.bedrooms)}
        more={t.moreOf(t.bedrooms)}
      />
      <Stepper
        label={t.bathrooms}
        value={draft.bathrooms}
        min={0}
        max={20}
        onChange={(bathrooms) => change({ bathrooms })}
        fewer={t.fewer(t.bathrooms)}
        more={t.moreOf(t.bathrooms)}
      />
      <Group title={t.tenure}>
        <Segmented
          value={draft.tenure}
          onChange={(tenure) => change({ tenure })}
          options={[
            { value: 'tenant', label: t.tenureOptions.tenant, icon: 'key' },
            { value: 'owner', label: t.tenureOptions.owner, icon: 'home' },
          ]}
        />
        {draft.tenure === 'tenant' && <Txt variant="muted">{t.landlord}</Txt>}
      </Group>
      {draft.tenure === 'tenant' && (
        <Field
          label={t.rent}
          placeholder={t.rentPlaceholder}
          keyboardType="number-pad"
          maxLength={9}
          value={draft.monthlyRent ? String(draft.monthlyRent) : ''}
          onChangeText={(text) => change({ monthlyRent: Number(text.replace(/\D/g, '')) || null })}
        />
      )}
    </>
  );
}

function WishStep({ draft, change }: StepProps) {
  const { colors } = useTheme();
  const { areaName } = usePlaces();
  const { wantedAreas } = draft;
  const toggle = (area: string) =>
    change({
      wantedAreas: wantedAreas.includes(area)
        ? wantedAreas.filter((id) => id !== area)
        : [...wantedAreas, area],
    });
  return (
    <>
      <Group title={t.wanted} note={t.wantedBody(MAX_WANTED)}>
        <PlaceSelect
          selected={wantedAreas}
          without={draft.area}
          max={MAX_WANTED}
          onPress={toggle}
        />
        {wantedAreas.length > 0 && (
          <View className="flex-row flex-wrap gap-sm">
            {wantedAreas.map((area) => (
              <PressableScale
                key={area}
                accessibilityRole="button"
                accessibilityLabel={strings.places.remove(areaName(area))}
                onPress={() => toggle(area)}
                className="h-[40px] flex-row items-center gap-[6px] rounded-full bg-primary pl-[16px] pr-[12px]"
              >
                <Txt variant="label" className="text-on-primary">
                  {areaName(area)}
                </Txt>
                <Icon name="close" size={16} color={colors['on-primary']} />
              </PressableScale>
            ))}
          </View>
        )}
      </Group>
      <Group title={t.minBedrooms}>
        <Segmented
          value={draft.minBedrooms}
          onChange={(minBedrooms) => change({ minBedrooms })}
          options={[0, 1, 2, 3, 4].map((count) => ({
            value: count,
            label: count === 0 ? strings.filters.any : `${count}+`,
          }))}
        />
      </Group>
    </>
  );
}

function PhotosStep({ draft, change, photoPicker }: StepProps) {
  const { colors } = useTheme();
  const { photos } = draft;

  return (
    <>
      <Group title={t.photos} note={t.photosBody}>
        <View className="flex-row flex-wrap gap-[10px]">
          {photos.map((uri, i) => (
            <View key={uri} className="h-[118px] w-[31%] overflow-hidden rounded-md bg-surface">
              <Image source={uri} style={{ width: '100%', height: '100%' }} contentFit="cover" />
              {i === 0 && (
                <View
                  pointerEvents="none"
                  className="absolute bottom-[8px] left-[8px] rounded-full bg-scrim/70 px-[10px] py-[3px]"
                >
                  <Txt variant="caption" className="text-on-primary">
                    {t.cover}
                  </Txt>
                </View>
              )}
              <View className="absolute right-[4px] top-[4px]">
                <IconButton
                  icon="close"
                  look="glass"
                  label={t.removePhoto(i + 1)}
                  onPress={() => change({ photos: photos.filter((item) => item !== uri) })}
                />
              </View>
            </View>
          ))}
          {photos.length < MAX_PHOTOS && (
            <PressableScale
              accessibilityRole="button"
              accessibilityLabel={t.addPhotos}
              disabled={photoPicker.busy}
              onPress={photoPicker.add}
              className={`h-[118px] items-center justify-center gap-sm rounded-md bg-surface ${photos.length === 0 ? 'w-full' : 'w-[31%]'}`}
            >
              {photoPicker.busy ? (
                <ActivityIndicator color={colors.text} />
              ) : (
                <Icon name="camera" size={26} color={colors.tint} />
              )}
              <Txt variant="caption" className="text-text">
                {t.addPhotos}
              </Txt>
            </PressableScale>
          )}
        </View>
        {photoPicker.failed && <Txt variant="error">{t.photosFailed}</Txt>}
      </Group>
      <Field
        label={t.landmark}
        placeholder={t.landmarkPlaceholder}
        maxLength={120}
        value={draft.landmark ?? ''}
        onChangeText={(landmark) => change({ landmark: landmark || null })}
      />
      <Field
        label={t.about}
        placeholder={t.aboutPlaceholder}
        maxLength={2000}
        multiline
        value={draft.description}
        onChangeText={(description) => change({ description })}
      />
    </>
  );
}

const steps = [HomeStep, DetailsStep, WishStep, PhotosStep];

function HomeForm({ home, waiting }: { home: SwapHome | null; waiting: boolean }) {
  const { userId } = useAuth();
  const [step, setStep] = useState(0);
  const [draft, setDraft] = useState<Draft>(home ?? empty);
  const save = useAction((input: SwapHomeInput) => api.saveSwapHome(input));

  // Kept here and not in the photo step, so the form can wait until the photos are ready.
  const pick = useAction(async (room: number) => {
    const added = await pickPhotos(room);
    setDraft((now) => ({ ...now, photos: [...now.photos, ...added].slice(0, MAX_PHOTOS) }));
  });

  const { area, propertyType, wantedAreas } = draft;
  const last = step === steps.length - 1;
  const ready = [area && propertyType, true, wantedAreas.length > 0, true][step];
  const Step = steps[step];

  function next() {
    // Asked early, so nobody fills in the whole form before finding out.
    if (!userId) return router.push('/sign-in');
    if (!last) return setStep(step + 1);
    if (!area || !propertyType) return;
    const input: SwapHomeInput = {
      area,
      propertyType,
      wantedAreas,
      landmark: draft.landmark?.trim() || null,
      description: draft.description.trim(),
      bedrooms: draft.bedrooms,
      bathrooms: draft.bathrooms,
      tenure: draft.tenure,
      monthlyRent: draft.tenure === 'tenant' ? draft.monthlyRent : null,
      photos: draft.photos,
      minBedrooms: draft.minBedrooms,
    };
    save.mutate(input, {
      onSuccess: () => {
        toast(home ? t.updated : api.isSample ? t.saved : t.savedPending);
        router.dismissTo('/swap');
      },
    });
  }

  return (
    <Sheet
      key={step}
      title={t.titles[step]}
      footer={
        <View className="gap-[12px]">
          {save.error && <Txt variant="error">{save.error.message}</Txt>}
          <View className="flex-row gap-sm">
            {step > 0 && (
              <Button
                title={t.back}
                kind="outline"
                disabled={save.isPending}
                onPress={() => setStep(step - 1)}
              />
            )}
            <Button
              title={last ? (home ? t.update : t.save) : t.next}
              className="flex-1"
              disabled={!ready || pick.isPending}
              loading={save.isPending || waiting}
              onPress={next}
            />
          </View>
        </View>
      }
    >
      <View
        className="-mt-sm flex-row gap-[6px]"
        accessibilityLabel={t.step(step + 1, steps.length)}
      >
        {steps.map((item, i) => (
          <View
            key={item.name}
            className={`h-[5px] flex-1 rounded-full ${i <= step ? 'bg-primary' : 'bg-border'}`}
          />
        ))}
      </View>
      <Animated.View entering={FadeInRight.duration(220)} style={{ gap: 32 }}>
        <Step
          photoPicker={{
            add: () => pick.mutate(MAX_PHOTOS - draft.photos.length),
            busy: pick.isPending,
            failed: pick.isError,
          }}
          draft={draft}
          change={(values) => setDraft((now) => ({ ...now, ...values }))}
        />
      </Animated.View>
    </Sheet>
  );
}

function SignedInForm() {
  const { userId } = useAuth();
  const mine = useMySwapHome();
  // Someone who signs in half way keeps the form open, so what they chose is not lost.
  const [signedInFirst] = useState(userId !== null);
  if (signedInFirst && !mine.isSuccess) {
    return (
      <Sheet title={t.titles[0]}>
        {mine.isError ? <ErrorMessage onRetry={mine.refetch} /> : <Loading />}
      </Sheet>
    );
  }
  const home = mine.data ?? null;
  return (
    <HomeForm key={home?.id ?? 'new'} home={home} waiting={userId !== null && mine.isPending} />
  );
}

export default function EditSwapHomeScreen() {
  const { ready } = useAuth();
  return ready ? (
    <SignedInForm />
  ) : (
    <Sheet title={t.titles[0]}>
      <Loading />
    </Sheet>
  );
}
