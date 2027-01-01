import { useQueryClient } from '@tanstack/react-query';
import { Image } from 'expo-image';
import { router, useLocalSearchParams } from 'expo-router';
import { useState } from 'react';
import { ScrollView, View } from 'react-native';
import { toast } from 'sonner-native';

import { Icon } from '@/components/icon';
import { Fact, Section } from '@/components/place-details';
import { PressableScale } from '@/components/pressable-scale';
import { goBack, Sheet } from '@/components/sheet';
import { AreaTags, swapTitle } from '@/components/swap-card';
import { Button, Chip, ErrorMessage, Field, Loading, Message, Txt } from '@/components/ui';
import { api } from '@/data/api';
import type { HomeDecision, HomeToCheck } from '@/data/types';
import { useAction, useHomeToCheck, usePlaces } from '@/hooks/queries';
import { openContact } from '@/lib/contact';
import { haptics } from '@/lib/haptics';
import { displayPhone } from '@/lib/phone';
import { formatMoney } from '@/lib/pricing';
import { strings } from '@/strings/en';
import { useTheme } from '@/theme/theme';

const t = strings.admin;
const LEVELS = strings.listing.levels.map((label, level) => ({ label, level })).slice(1);

function Photos({ home }: { home: HomeToCheck }) {
  if (home.photos.length === 0) return <Txt variant="muted">{t.noPhotos}</Txt>;
  return (
    <ScrollView
      horizontal
      showsHorizontalScrollIndicator={false}
      contentContainerStyle={{ gap: 10 }}
    >
      {home.photos.map((photo, index) => (
        <PressableScale
          key={photo}
          accessibilityRole="button"
          accessibilityLabel={t.openPhoto(index + 1)}
          onPress={() =>
            router.push({
              pathname: '/photos/[id]',
              params: { id: home.id, index, kind: 'swap' },
            })
          }
        >
          <Image
            source={photo}
            style={{ width: 220, height: 164, borderRadius: 20 }}
            contentFit="cover"
          />
        </PressableScale>
      ))}
    </ScrollView>
  );
}

function Resident({ home }: { home: HomeToCheck }) {
  const { name, phone } = home.owner;
  const contact = (method: 'whatsapp' | 'call') =>
    openContact(method, async () => home.owner, {
      message: t.message(home.reference),
      missing: t.noPhone,
    });
  return (
    <Section title={t.resident}>
      <View>
        <Txt variant="strong">{name ?? t.noName}</Txt>
        {phone && <Txt variant="muted">{displayPhone(`+${phone.replace(/^\+/, '')}`)}</Txt>}
      </View>
      <View className="flex-row gap-[10px]">
        <View className="flex-1">
          <Button
            title={strings.profile.contactMethods.whatsapp}
            icon="whatsapp"
            kind="outline"
            onPress={() => contact('whatsapp')}
          />
        </View>
        <View className="flex-1">
          <Button
            title={strings.profile.contactMethods.call}
            icon="phone"
            kind="outline"
            onPress={() => contact('call')}
          />
        </View>
      </View>
    </Section>
  );
}

/** Each check includes the ones above it, so choosing one fills all the circles before it. */
function LevelPicker({ level, onChange }: { level: number; onChange: (level: number) => void }) {
  const { colors } = useTheme();
  return (
    <Section title={t.checked}>
      <Txt variant="muted">{t.checkedBody}</Txt>
      <View className="gap-[8px]">
        {LEVELS.map((item) => {
          const done = item.level <= level;
          return (
            <PressableScale
              key={item.level}
              accessibilityRole="radio"
              accessibilityLabel={item.label}
              accessibilityState={{ selected: item.level === level }}
              scaleTo={0.98}
              onPress={() => {
                haptics.select();
                onChange(item.level);
              }}
              className={`min-h-[56px] flex-row items-center gap-md rounded-md px-md py-[10px] ${done ? 'bg-success-soft' : 'bg-surface'}`}
            >
              <View
                className={`h-[26px] w-[26px] items-center justify-center rounded-full ${done ? 'bg-success' : 'border-2 border-border'}`}
              >
                {done && <Icon name="check" size={14} color={colors.background} />}
              </View>
              <Txt variant="label" className="flex-1">
                {item.label}
              </Txt>
            </PressableScale>
          );
        })}
      </View>
    </Section>
  );
}

function CheckHome({ home }: { home: HomeToCheck }) {
  const { areaName } = usePlaces();
  const [level, setLevel] = useState(0);
  const [turningDown, setTurningDown] = useState(false);
  const [note, setNote] = useState('');
  const queryClient = useQueryClient();
  const decide = useAction(async (decision: HomeDecision) => {
    try {
      await api.decideHome(decision);
    } catch (error) {
      // Usually the resident has just edited the home, so show what it looks like now.
      queryClient.invalidateQueries({ queryKey: ['me'] });
      setLevel(0);
      throw error;
    }
    haptics.success();
    toast(decision.approve ? t.approved : t.turnedDown);
    goBack();
  });
  const waiting = home.status === 'pending';
  const open = waiting || home.status === 'approved' || home.status === 'paused';

  const footer = turningDown ? (
    <View className="flex-row gap-[10px]">
      <Button title={t.back} kind="outline" onPress={() => setTurningDown(false)} />
      <View className="flex-1">
        <Button
          title={t.sendReason}
          loading={decide.isPending}
          disabled={note.trim() === ''}
          onPress={() => decide.mutate({ home, approve: false, note: note.trim() })}
        />
      </View>
    </View>
  ) : waiting ? (
    <View className="flex-row gap-[10px]">
      <Button title={t.turnDown} kind="outline" onPress={() => setTurningDown(true)} />
      <View className="flex-1">
        <Button
          title={t.approve}
          loading={decide.isPending}
          disabled={level === 0}
          onPress={() => decide.mutate({ home, approve: true, level })}
        />
      </View>
    </View>
  ) : open ? (
    <Button title={t.takeDown} kind="danger" onPress={() => setTurningDown(true)} />
  ) : undefined;

  return (
    <Sheet title={home.reference} footer={footer}>
      {decide.isError && <Txt variant="error">{t.failed}</Txt>}
      {turningDown ? (
        <View className="gap-md">
          <Field
            label={t.reason}
            placeholder={t.reasonPlaceholder}
            value={note}
            onChangeText={setNote}
            maxLength={500}
            multiline
          />
          <View className="flex-row flex-wrap gap-sm">
            {t.reasons.map((reason) => (
              <Chip
                key={reason}
                label={reason}
                selected={note === reason}
                onPress={() => setNote(reason)}
              />
            ))}
          </View>
        </View>
      ) : (
        <>
          <View className="gap-md">
            <View className="gap-[2px]">
              <Txt variant="subtitle">{swapTitle(home, areaName)}</Txt>
              <Txt variant="muted">
                {[home.landmark, t.status[home.status]].filter(Boolean).join(' · ')}
              </Txt>
            </View>
            <Photos home={home} />
            <View className="flex-row gap-[10px]">
              <Fact icon="bed" value={strings.listing.bedrooms(home.bedrooms)} />
              <Fact icon="bath" value={strings.listing.bathrooms(home.bathrooms)} />
              <Fact icon="key" value={strings.swap.tenure[home.tenure]} />
            </View>
            {home.monthlyRent !== null && (
              <Txt variant="label">
                {`${strings.swap.rentNow}: ${formatMoney(home.monthlyRent)} ${strings.units.month}`}
              </Txt>
            )}
            {home.description !== '' && <Txt>{home.description}</Txt>}
          </View>
          <Resident home={home} />
          <Section title={t.wants}>
            <View
              className="flex-row"
              accessibilityLabel={home.wantedAreas.map(areaName).join(', ')}
            >
              <AreaTags areas={home.wantedAreas} />
            </View>
          </Section>
          {waiting && <LevelPicker level={level} onChange={setLevel} />}
        </>
      )}
    </Sheet>
  );
}

export default function CheckHomeScreen() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const { data: home, isPending, isError, refetch } = useHomeToCheck(id);
  if (home) return <CheckHome home={home} />;
  return (
    <Sheet>
      {isPending ? (
        <Loading />
      ) : isError ? (
        <ErrorMessage onRetry={refetch} />
      ) : (
        <Message icon="home" title={t.gone} />
      )}
    </Sheet>
  );
}
