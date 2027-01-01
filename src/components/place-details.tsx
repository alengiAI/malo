import type { ReactNode } from 'react';
import { View } from 'react-native';

import type { Listing } from '@/data/types';
import { usePlaces } from '@/hooks/queries';
import { formatDay } from '@/lib/dates';
import { approximatePoint } from '@/lib/location';
import { strings } from '@/strings/en';
import { useTheme } from '@/theme/theme';

import { CircleMap } from './circle-map';
import { Icon, type IconName } from './icon';
import { Txt } from './ui';

const t = strings.listing;

/** Listings and swap homes are shown with the same parts. */
type Verified = Pick<Listing, 'verificationLevel' | 'lastVerifiedAt'>;
type Located = Pick<Listing, 'id' | 'area' | 'landmark'>;

export const Section = ({ title, children }: { title: string; children: ReactNode }) => (
  <View className="gap-md">
    <Txt variant="subtitle">{title}</Txt>
    {children}
  </View>
);

export function Fact({ icon, value }: { icon: IconName; value: string }) {
  const { colors } = useTheme();
  return (
    <View className="flex-1 gap-sm rounded-md bg-surface p-[14px]">
      <Icon name={icon} size={22} color={colors.tint} />
      <Txt variant="label" numberOfLines={1} adjustsFontSizeToFit>
        {value}
      </Txt>
    </View>
  );
}

/** The checks in the order the team does them, joined by a line that stops where they stopped. */
export function Checks({ place }: { place: Verified }) {
  const { colors } = useTheme();
  const steps = t.levels.slice(1);
  return (
    <Section title={t.trust}>
      <View>
        {steps.map((label, i) => {
          const done = place.verificationLevel > i;
          const last = i === steps.length - 1;
          return (
            <View key={label} className="flex-row gap-md">
              <View className="items-center">
                <View
                  className={`h-[28px] w-[28px] items-center justify-center rounded-full ${done ? 'bg-success' : 'border-2 border-border'}`}
                >
                  {done && <Icon name="check" size={15} color={colors.background} />}
                </View>
                {!last && (
                  <View
                    className={`w-[2px] flex-1 ${place.verificationLevel > i + 1 ? 'bg-success' : 'bg-border'}`}
                  />
                )}
              </View>
              <Txt
                variant={done ? 'label' : 'muted'}
                className={`flex-1 pt-[3px] ${last ? '' : 'pb-[22px]'}`}
              >
                {label}
              </Txt>
            </View>
          );
        })}
      </View>
      <Txt variant="caption">
        {place.lastVerifiedAt && `${t.lastChecked(formatDay(place.lastVerifiedAt))}. `}
        {t.trustNote}
      </Txt>
    </Section>
  );
}

export function Where({ place, note }: { place: Located; note: string }) {
  const { areaOf, areaName } = usePlaces();
  const area = areaOf(place.area);
  const point = approximatePoint(place.id, area?.center);
  return (
    <Section title={t.where}>
      {point && <CircleMap point={point} height={220} radius={650} zoom={0.032} />}
      <View className="gap-[2px]">
        <Txt variant="strong">
          {[areaName(place.area), area?.knownAs, place.landmark].filter(Boolean).join(', ')}
        </Txt>
        {point && <Txt variant="muted">{note}</Txt>}
      </View>
    </Section>
  );
}
