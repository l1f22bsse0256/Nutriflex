import { Ionicons } from '@expo/vector-icons';
import { MotiView } from 'moti';
import { useEffect, useMemo, useState } from 'react';
import { StyleSheet, Text, View } from 'react-native';
import Svg, { Circle, Ellipse, Line } from 'react-native-svg';
import {
  MOTION_LABELS,
  motionColor,
  resolveCoachCues,
  resolveDummyMotion,
  type DummyMotion,
} from '../utils/exerciseDummyMotion';
import { theme } from '../theme';
import { RF, RS } from '../theme/responsive';

type Props = {
  exerciseName: string;
  instructions?: string[];
  compact?: boolean;
  height?: number;
};

type Limb = { x1: number; y1: number; x2: number; y2: number; w?: number };

function poseLimbs(motion: DummyMotion, s: number): Limb[] {
  const cx = s / 2;
  switch (motion) {
    case 'squat':
      return [
        { x1: cx, y1: s * 0.22, x2: cx, y2: s * 0.42, w: 14 },
        { x1: cx, y1: s * 0.28, x2: cx - s * 0.2, y2: s * 0.38, w: 5 },
        { x1: cx, y1: s * 0.28, x2: cx + s * 0.2, y2: s * 0.38, w: 5 },
        { x1: cx - s * 0.06, y1: s * 0.42, x2: cx - s * 0.2, y2: s * 0.72, w: 5 },
        { x1: cx + s * 0.06, y1: s * 0.42, x2: cx + s * 0.2, y2: s * 0.72, w: 5 },
        { x1: cx - s * 0.2, y1: s * 0.72, x2: cx - s * 0.22, y2: s * 0.88, w: 4 },
        { x1: cx + s * 0.2, y1: s * 0.72, x2: cx + s * 0.22, y2: s * 0.88, w: 4 },
      ];
    case 'deadlift':
      return [
        { x1: cx, y1: s * 0.3, x2: cx + s * 0.08, y2: s * 0.48, w: 14 },
        { x1: cx + s * 0.08, y1: s * 0.35, x2: cx - s * 0.18, y2: s * 0.55, w: 5 },
        { x1: cx + s * 0.08, y1: s * 0.35, x2: cx + s * 0.22, y2: s * 0.55, w: 5 },
        { x1: cx, y1: s * 0.48, x2: cx - s * 0.12, y2: s * 0.78, w: 5 },
        { x1: cx + s * 0.12, y1: s * 0.48, x2: cx + s * 0.14, y2: s * 0.78, w: 5 },
      ];
    case 'bench':
    case 'pushup':
      return [
        { x1: cx, y1: s * 0.48, x2: cx + s * 0.22, y2: s * 0.5, w: 12 },
        { x1: cx + s * 0.22, y1: s * 0.5, x2: cx + s * 0.32, y2: s * 0.42, w: 5 },
        { x1: cx + s * 0.22, y1: s * 0.5, x2: cx + s * 0.32, y2: s * 0.58, w: 5 },
        { x1: cx, y1: s * 0.48, x2: cx - s * 0.05, y2: s * 0.62, w: 4 },
        { x1: cx, y1: s * 0.48, x2: cx + s * 0.05, y2: s * 0.62, w: 4 },
      ];
    case 'overhead':
      return [
        { x1: cx, y1: s * 0.32, x2: cx, y2: s * 0.52, w: 14 },
        { x1: cx, y1: s * 0.34, x2: cx - s * 0.18, y2: s * 0.12, w: 5 },
        { x1: cx, y1: s * 0.34, x2: cx + s * 0.18, y2: s * 0.12, w: 5 },
        { x1: cx - s * 0.05, y1: s * 0.52, x2: cx - s * 0.12, y2: s * 0.82, w: 5 },
        { x1: cx + s * 0.05, y1: s * 0.52, x2: cx + s * 0.12, y2: s * 0.82, w: 5 },
      ];
    case 'pullup':
    case 'row':
    case 'curl':
      return [
        { x1: cx, y1: s * 0.22, x2: cx, y2: s * 0.44, w: 14 },
        { x1: cx, y1: s * 0.28, x2: cx - s * 0.22, y2: s * 0.38, w: 5 },
        { x1: cx, y1: s * 0.28, x2: cx + s * 0.22, y2: s * 0.38, w: 5 },
        { x1: cx - s * 0.05, y1: s * 0.44, x2: cx - s * 0.1, y2: s * 0.78, w: 5 },
        { x1: cx + s * 0.05, y1: s * 0.44, x2: cx + s * 0.1, y2: s * 0.78, w: 5 },
      ];
    case 'lunge':
      return [
        { x1: cx, y1: s * 0.2, x2: cx, y2: s * 0.4, w: 14 },
        { x1: cx, y1: s * 0.26, x2: cx - s * 0.16, y2: s * 0.36, w: 5 },
        { x1: cx, y1: s * 0.26, x2: cx + s * 0.16, y2: s * 0.36, w: 5 },
        { x1: cx - s * 0.04, y1: s * 0.4, x2: cx - s * 0.22, y2: s * 0.78, w: 5 },
        { x1: cx + s * 0.04, y1: s * 0.4, x2: cx + s * 0.08, y2: s * 0.62, w: 5 },
      ];
    case 'plank':
    case 'climber':
      return [
        { x1: cx - s * 0.18, y1: s * 0.48, x2: cx + s * 0.18, y2: s * 0.5, w: 12 },
        { x1: cx - s * 0.18, y1: s * 0.48, x2: cx - s * 0.28, y2: s * 0.42, w: 4 },
        { x1: cx + s * 0.18, y1: s * 0.5, x2: cx + s * 0.28, y2: s * 0.58, w: 4 },
        { x1: cx - s * 0.05, y1: s * 0.5, x2: cx - s * 0.08, y2: s * 0.68, w: 4 },
        { x1: cx + s * 0.05, y1: s * 0.5, x2: cx + s * 0.1, y2: s * 0.65, w: 4 },
      ];
    case 'swimming':
      return [
        { x1: cx - s * 0.2, y1: s * 0.46, x2: cx + s * 0.2, y2: s * 0.48, w: 12 },
        { x1: cx + s * 0.2, y1: s * 0.48, x2: cx + s * 0.34, y2: s * 0.4, w: 4 },
        { x1: cx - s * 0.2, y1: s * 0.46, x2: cx - s * 0.34, y2: s * 0.54, w: 4 },
        { x1: cx - s * 0.08, y1: s * 0.48, x2: cx - s * 0.12, y2: s * 0.58, w: 3 },
        { x1: cx + s * 0.08, y1: s * 0.48, x2: cx + s * 0.14, y2: s * 0.58, w: 3 },
      ];
    case 'cycling':
      return [
        { x1: cx, y1: s * 0.28, x2: cx + s * 0.1, y2: s * 0.42, w: 12 },
        { x1: cx + s * 0.1, y1: s * 0.32, x2: cx - s * 0.08, y2: s * 0.38, w: 4 },
        { x1: cx + s * 0.05, y1: s * 0.42, x2: cx - s * 0.12, y2: s * 0.52, w: 5 },
        { x1: cx + s * 0.12, y1: s * 0.42, x2: cx + s * 0.28, y2: s * 0.52, w: 5 },
      ];
    case 'jack':
      return [
        { x1: cx, y1: s * 0.18, x2: cx, y2: s * 0.38, w: 14 },
        { x1: cx, y1: s * 0.22, x2: cx - s * 0.28, y2: s * 0.08, w: 5 },
        { x1: cx, y1: s * 0.22, x2: cx + s * 0.28, y2: s * 0.08, w: 5 },
        { x1: cx - s * 0.06, y1: s * 0.38, x2: cx - s * 0.24, y2: s * 0.78, w: 5 },
        { x1: cx + s * 0.06, y1: s * 0.38, x2: cx + s * 0.24, y2: s * 0.78, w: 5 },
      ];
    case 'running':
    case 'jogging':
    case 'walking':
    case 'dancing':
      return [
        { x1: cx, y1: s * 0.16, x2: cx, y2: s * 0.36, w: 14 },
        { x1: cx, y1: s * 0.22, x2: cx - s * 0.2, y2: s * 0.32, w: 5 },
        { x1: cx, y1: s * 0.22, x2: cx + s * 0.14, y2: s * 0.28, w: 5 },
        { x1: cx - s * 0.04, y1: s * 0.36, x2: cx - s * 0.18, y2: s * 0.62, w: 5 },
        { x1: cx + s * 0.04, y1: s * 0.36, x2: cx + s * 0.2, y2: s * 0.78, w: 5 },
      ];
    case 'yoga':
      return [
        { x1: cx, y1: s * 0.14, x2: cx, y2: s * 0.38, w: 14 },
        { x1: cx, y1: s * 0.2, x2: cx - s * 0.24, y2: s * 0.08, w: 5 },
        { x1: cx, y1: s * 0.2, x2: cx + s * 0.24, y2: s * 0.08, w: 5 },
        { x1: cx - s * 0.08, y1: s * 0.38, x2: cx - s * 0.2, y2: s * 0.72, w: 5 },
        { x1: cx + s * 0.08, y1: s * 0.38, x2: cx + s * 0.2, y2: s * 0.72, w: 5 },
      ];
    case 'burpee':
      return [
        { x1: cx, y1: s * 0.24, x2: cx, y2: s * 0.44, w: 14 },
        { x1: cx, y1: s * 0.28, x2: cx - s * 0.18, y2: s * 0.58, w: 5 },
        { x1: cx, y1: s * 0.28, x2: cx + s * 0.18, y2: s * 0.58, w: 5 },
        { x1: cx - s * 0.06, y1: s * 0.44, x2: cx - s * 0.14, y2: s * 0.72, w: 5 },
        { x1: cx + s * 0.06, y1: s * 0.44, x2: cx + s * 0.14, y2: s * 0.72, w: 5 },
      ];
    default:
      return [
        { x1: cx, y1: s * 0.18, x2: cx, y2: s * 0.4, w: 14 },
        { x1: cx, y1: s * 0.24, x2: cx - s * 0.18, y2: s * 0.34, w: 5 },
        { x1: cx, y1: s * 0.24, x2: cx + s * 0.18, y2: s * 0.34, w: 5 },
        { x1: cx - s * 0.05, y1: s * 0.4, x2: cx - s * 0.12, y2: s * 0.78, w: 5 },
        { x1: cx + s * 0.05, y1: s * 0.4, x2: cx + s * 0.12, y2: s * 0.78, w: 5 },
      ];
  }
}

function animForMotion(motion: DummyMotion) {
  switch (motion) {
    case 'squat':
    case 'burpee':
    case 'lunge':
      return { translateY: [0, 14, 0] as number[], duration: 900 };
    case 'jack':
      return { scale: [1, 1.12, 1] as number[], duration: 550 };
    case 'running':
      return { translateX: [-6, 6, -6] as number[], duration: 400 };
    case 'jogging':
    case 'walking':
      return { translateX: [-4, 4, -4] as number[], duration: 600 };
    case 'cycling':
      return { rotate: ['0deg', '8deg', '0deg', '-8deg', '0deg'] as string[], duration: 800 };
    case 'swimming':
      return { translateX: [-8, 8, -8] as number[], duration: 700 };
    case 'plank':
    case 'climber':
      return { translateY: [0, 6, 0] as number[], duration: 450 };
    case 'overhead':
    case 'curl':
      return { translateY: [0, -10, 0] as number[], duration: 800 };
    case 'pushup':
    case 'bench':
      return { translateY: [0, 8, 0] as number[], duration: 700 };
    case 'pullup':
    case 'row':
      return { translateY: [0, -8, 0] as number[], duration: 750 };
    case 'deadlift':
      return { rotate: ['0deg', '-12deg', '0deg'] as string[], duration: 1000 };
    case 'dancing':
    case 'yoga':
      return { rotate: ['-3deg', '3deg', '-3deg'] as string[], duration: 1200 };
    default:
      return { translateY: [0, 5, 0] as number[], duration: 900 };
  }
}

function AnimatedDummy({
  motion,
  size,
  color,
}: {
  motion: DummyMotion;
  size: number;
  color: string;
}) {
  const cx = size / 2;
  const limbs = poseLimbs(motion, size);
  const anim = animForMotion(motion);
  const headY =
    motion === 'plank' || motion === 'climber' || motion === 'swimming' || motion === 'pushup' || motion === 'bench'
      ? size * 0.44
      : size * 0.14;

  return (
    <View style={{ width: size, height: size, alignItems: 'center', justifyContent: 'center' }}>
      <MotiView
        animate={anim}
        transition={{ type: 'timing', duration: anim.duration, loop: true }}
        style={{ width: size, height: size }}
      >
        <Svg width={size} height={size}>
          {limbs.map((l, i) => (
            <Line
              key={i}
              x1={l.x1}
              y1={l.y1}
              x2={l.x2}
              y2={l.y2}
              stroke={color}
              strokeWidth={l.w ?? 5}
              strokeLinecap="round"
            />
          ))}
          <Ellipse cx={cx} cy={headY} rx={size * 0.08} ry={size * 0.09} fill={color} />
          {(motion === 'cycling' || motion === 'running' || motion === 'jogging') && (
            <>
              <Circle cx={cx - size * 0.12} cy={size * 0.58} r={size * 0.06} stroke={color} strokeWidth={3} fill="none" />
              <Circle cx={cx + size * 0.22} cy={size * 0.58} r={size * 0.06} stroke={color} strokeWidth={3} fill="none" />
            </>
          )}
        </Svg>
      </MotiView>
    </View>
  );
}

export function ExerciseDummyCoach({
  exerciseName,
  instructions = [],
  compact = false,
  height,
}: Props) {
  const motion = useMemo(() => resolveDummyMotion(exerciseName), [exerciseName]);
  const color = useMemo(() => motionColor(motion, exerciseName), [motion, exerciseName]);
  const cues = useMemo(() => resolveCoachCues(exerciseName, instructions), [exerciseName, instructions]);
  const [cueIndex, setCueIndex] = useState(0);

  useEffect(() => setCueIndex(0), [exerciseName]);

  useEffect(() => {
    if (compact || cues.length <= 1) return;
    const timer = setInterval(() => setCueIndex((i) => (i + 1) % cues.length), 2800);
    return () => clearInterval(timer);
  }, [compact, cues.length, exerciseName]);

  const boxHeight = height ?? (compact ? RS(72) : RS(220));
  const dummySize = compact ? RS(58) : RS(150);
  const currentCue = cues[cueIndex] ?? MOTION_LABELS[motion];

  if (compact) {
    return (
      <View style={[styles.compactWrap, { width: boxHeight, height: boxHeight, backgroundColor: `${color}14` }]}>
        <AnimatedDummy motion={motion} size={dummySize} color={color} />
      </View>
    );
  }

  return (
    <View style={[styles.wrap, { borderColor: `${color}33` }]}>
      <View style={styles.stage}>
        <View style={[styles.dummyBox, { backgroundColor: `${color}12` }]}>
          <AnimatedDummy motion={motion} size={dummySize} color={color} />
          <Text style={[styles.motionTag, { color }]}>{MOTION_LABELS[motion]}</Text>
        </View>

        <MotiView
          key={`cue-${cueIndex}`}
          from={{ opacity: 0, translateY: 6 }}
          animate={{ opacity: 1, translateY: 0 }}
          transition={{ type: 'timing', duration: 300 }}
          style={styles.speechBubble}
        >
          <View style={styles.coachRow}>
            <View style={[styles.coachAvatar, { backgroundColor: color }]}>
              <Ionicons name="body" size={16} color="#fff" />
            </View>
            <Text style={styles.coachLabel}>{exerciseName}</Text>
          </View>
          <Text style={styles.speechText}>
            You should: <Text style={styles.speechEmphasis}>{currentCue}</Text>
          </Text>
          {cues.length > 1 ? (
            <Text style={[styles.stepHint, { color }]}>Tip {cueIndex + 1}/{cues.length}</Text>
          ) : null}
        </MotiView>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  wrap: {
    marginBottom: theme.spacing.md,
    borderRadius: theme.radius.xl,
    backgroundColor: theme.colors.backgroundAlt,
    borderWidth: 1,
    overflow: 'hidden',
  },
  stage: { flexDirection: 'row', alignItems: 'stretch', padding: theme.spacing.md, gap: RS(10) },
  dummyBox: {
    alignItems: 'center',
    justifyContent: 'center',
    borderRadius: theme.radius.lg,
    paddingVertical: RS(8),
    paddingHorizontal: RS(6),
    minWidth: RS(140),
  },
  motionTag: {
    marginTop: RS(4),
    fontSize: RF(10),
    fontWeight: '800',
    textTransform: 'uppercase',
    letterSpacing: 0.4,
    textAlign: 'center',
  },
  speechBubble: {
    flex: 1,
    backgroundColor: theme.colors.surface,
    borderRadius: theme.radius.lg,
    padding: RS(12),
    borderWidth: 1,
    borderColor: theme.colors.borderLight,
    justifyContent: 'center',
  },
  coachRow: { flexDirection: 'row', alignItems: 'center', gap: RS(8), marginBottom: RS(8) },
  coachAvatar: {
    width: 26,
    height: 26,
    borderRadius: 13,
    alignItems: 'center',
    justifyContent: 'center',
  },
  coachLabel: { flex: 1, fontSize: RF(12), fontWeight: '800', color: theme.colors.text },
  speechText: { fontSize: RF(14), lineHeight: RF(20), color: theme.colors.textSecondary },
  speechEmphasis: { color: theme.colors.text, fontWeight: '800' },
  stepHint: { marginTop: RS(8), fontSize: RF(11), fontWeight: '700' },
  compactWrap: {
    borderRadius: theme.radius.md,
    alignItems: 'center',
    justifyContent: 'center',
    overflow: 'hidden',
  },
});
