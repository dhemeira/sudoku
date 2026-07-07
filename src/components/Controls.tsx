import { CircleQuestionMarkIcon } from 'lucide-react';
import NumPad from './NumPad';
import Tooltip from './ui/Tooltip';
import { type Dispatch, type SetStateAction } from 'react';
import { useTranslation } from 'react-i18next';

interface Props {
  setIsPencilCornerMode: Dispatch<SetStateAction<boolean>>;
  setIsPencilCenterMode: Dispatch<SetStateAction<boolean>>;
  isPencilCornerMode: boolean;
  isPencilCenterMode: boolean;
  longPressDigit: number | null;
  onDigit: (digit: number) => void;
  onCornerMark: (digit: number) => void;
  onCenterMark: (digit: number) => void;
  onErase: () => void;
  onLongPressDigit: (digit: number) => void;
  onClearLongPress: () => void;
}

function Controls({
  setIsPencilCornerMode,
  setIsPencilCenterMode,
  isPencilCornerMode,
  isPencilCenterMode,
  longPressDigit,
  onDigit,
  onCornerMark,
  onCenterMark,
  onErase,
  onLongPressDigit,
  onClearLongPress,
}: Props) {
  const { t } = useTranslation();
  return (
    <div className="relative mx-auto flex w-117 max-w-full flex-col items-center justify-center gap-1 text-center text-2xl md:mr-auto md:ml-0">
      <Tooltip icon={CircleQuestionMarkIcon}>
        <div className="flex flex-row gap-2">
          <span>SHIFT: {t('corner')}</span>
          <span>CTRL: {t('center')}</span>
        </div>
        <span>
          WASD / {t('arrows')}: {t('navigation')}
        </span>
        <span>
          {t('numbers')}: {t('placeDigit')}
        </span>
        <span>BACKSPACE / DELETE / 0: {t('erase')}</span>
      </Tooltip>
      <NumPad
        setIsPencilCornerMode={setIsPencilCornerMode}
        setIsPencilCenterMode={setIsPencilCenterMode}
        isPencilCornerMode={isPencilCornerMode}
        isPencilCenterMode={isPencilCenterMode}
        longPressDigit={longPressDigit}
        onDigit={onDigit}
        onCornerMark={onCornerMark}
        onCenterMark={onCenterMark}
        onErase={onErase}
        onLongPressDigit={onLongPressDigit}
        onClearLongPress={onClearLongPress}
      />
    </div>
  );
}

export default Controls;
