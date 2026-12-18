import { UIAbility, AbilityConstant, Want } from '@kit.AbilityKit';
import { hilog } from '@kit.PerformanceAnalysisKit';
import { window } from '@kit.ArkUI';

export default class EntryAbility extends UIAbility {
  onCreate(want: Want, launchParam: AbilityConstant.LaunchParam): void {
    hilog.info(0x0000, 'StarPet', 'EntryAbility onCreate');
  }

  onDestroy(): void {
    hilog.info(0x0000, 'StarPet', 'EntryAbility onDestroy');
  }

  onWindowStageCreate(windowStage: window.WindowStage): void {
    hilog.info(0x0000, 'StarPet', 'EntryAbility onWindowStageCreate');
    windowStage.loadContent('pages/Index', (err: Error) => {
      if (err) {
        hilog.error(0x0000, 'StarPet', 'Failed to load content: %{public}s', err.message);
        return;
      }
      hilog.info(0x0000, 'StarPet', 'Succeeded in loading content');
    });
  }

  onWindowStageDestroy(): void {
    hilog.info(0x0000, 'StarPet', 'EntryAbility onWindowStageDestroy');
  }

  onForeground(): void {
    hilog.info(0x0000, 'StarPet', 'EntryAbility onForeground');
  }

  onBackground(): void {
    hilog.info(0x0000, 'StarPet', 'EntryAbility onBackground');
  }
}
