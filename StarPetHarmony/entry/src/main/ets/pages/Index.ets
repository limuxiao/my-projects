@Entry
@Component
struct Index {
  @State mood: number = 92;
  @State bubble: string = '今天也要开心呀！';
  @State showBubble: boolean = true;

  // 自动场景模式：框架自动创建相机、光源，并支持旋转/缩放手势
  private sceneOptions: SceneOptions = {
    scene: $rawfile('gltf/pet.glb'),
    modelType: ModelType.SURFACE
  };

  private say(text: string): void {
    this.bubble = text;
    this.showBubble = true;
    setTimeout(() => {
      this.showBubble = false;
    }, 2200);
  }

  build() {
    Column() {
      Row() {
        Text('星野宠物')
          .fontSize(18)
          .fontWeight(FontWeight.Bold)
          .fontColor('#FFFFFF');
        Blank();
        Text('Lv.1 星狸')
          .fontSize(12)
          .fontColor('#FFD16B')
          .fontWeight(FontWeight.Medium);
      }
      .width('100%')
      .padding({ left: 20, right: 20, top: 14, bottom: 8 });

      Stack() {
        Component3D(this.sceneOptions)
          .width('100%')
          .height('100%')
          .renderWidth('100%')
          .renderHeight('100%');

        if (this.showBubble) {
          Text(this.bubble)
            .fontSize(12)
            .fontColor('#182238')
            .backgroundColor('#FFFFFF')
            .padding({ left: 14, right: 14, top: 8, bottom: 8 })
            .borderRadius(14)
            .margin({ bottom: 20 });
        }
      }
      .width('calc(100% - 32px)')
      .layoutWeight(1)
      .margin({ top: 8, bottom: 8 })
      .borderRadius(24)
      .clip(true)
      .linearGradient({
        angle: 180,
        colors: [['#23306B', 0], ['#121B45', 0.5], ['#090F2B', 1]]
      });

      Text('拖动旋转 360° · 双指缩放')
        .fontSize(11)
        .fontColor('#9AA8C8')
        .margin({ bottom: 12 });

      Row({ space: 10 }) {
        Button('拍一拍')
          .fontSize(12)
          .backgroundColor('#3AA8FF')
          .onClick(() => {
            this.mood = Math.min(100, this.mood + 2);
            this.say('摸摸头，好舒服呀～');
          });
        Button('说句话')
          .fontSize(12)
          .backgroundColor('#FF9E5E')
          .onClick(() => this.say('和你聊天最开心了！'));
        Button('喂食')
          .fontSize(12)
          .backgroundColor('#A06BFF')
          .onClick(() => {
            this.mood = Math.min(100, this.mood + 5);
            this.say('好好吃，谢谢你！');
          });
      }
      .width('100%')
      .justifyContent(FlexAlign.Center)
      .padding({ left: 20, right: 20 });

      Text('心情 ' + this.mood)
        .fontSize(12)
        .fontColor('#5EE7FF')
        .margin({ top: 14, bottom: 24 });
    }
    .width('100%')
    .height('100%')
    .backgroundColor('#060A1C');
  }
}
