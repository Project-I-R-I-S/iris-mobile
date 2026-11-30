import { NativeStackScreenProps } from '@react-navigation/native-stack';
import { Droplets, Moon, Scale, Utensils } from '@tamagui/lucide-icons';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { Button, H1, Paragraph, Text, XStack, YStack } from 'tamagui';

import { IconBadge } from '@/components/ui/IconBadge';
import { AuthStackParamList } from '@/navigation/types';

type Props = NativeStackScreenProps<AuthStackParamList, 'Welcome'>;

const FEATURES = [
  { icon: Utensils, color: 'orange10', title: 'Food', body: 'Search a food and the macros fill in' },
  { icon: Droplets, color: 'blue10', title: 'Water', body: 'One tap per glass, drinks count too' },
  { icon: Moon, color: 'purple10', title: 'Sleep', body: 'See your week against an 8 hour night' },
  { icon: Scale, color: 'green10', title: 'Weight', body: 'Trend line and BMI, no fuss' },
] as const;

export function WelcomeScreen({ navigation }: Props) {
  const insets = useSafeAreaInsets();
  return (
    <YStack flex={1} backgroundColor="$background" paddingTop={insets.top + 32} paddingBottom={insets.bottom + 24} paddingHorizontal="$5">
      <YStack flex={1} justifyContent="center" gap="$6" maxWidth={440} width="100%" alignSelf="center">
        <YStack gap="$2">
          <Text color="$green10" fontWeight="700" letterSpacing={2} fontSize="$3">
            I.R.I.S
          </Text>
          <H1 fontWeight="800" letterSpacing={-1} lineHeight="$10">
            Your day, at a glance.
          </H1>
          <Paragraph color="$color10" size="$5">
            Food, water, sleep and weight in one calm daily view.
          </Paragraph>
        </YStack>
        <YStack gap="$4">
          {FEATURES.map((f) => (
            <XStack key={f.title} gap="$3" alignItems="center">
              <IconBadge icon={f.icon} color={f.color} size={40} />
              <YStack flex={1}>
                <Text fontWeight="600">{f.title}</Text>
                <Paragraph size="$3" color="$color10">
                  {f.body}
                </Paragraph>
              </YStack>
            </XStack>
          ))}
        </YStack>
      </YStack>
      <YStack gap="$3" maxWidth={440} width="100%" alignSelf="center">
        <Button size="$5" theme="accent" borderRadius={999} onPress={() => navigation.navigate('Signup')}>
          Get started
        </Button>
        <Button size="$5" borderRadius={999} variant="outlined" onPress={() => navigation.navigate('Login')}>
          I already have an account
        </Button>
      </YStack>
    </YStack>
  );
}
