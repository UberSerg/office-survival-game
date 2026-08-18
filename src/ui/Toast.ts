export class Toast {
  private text: Phaser.GameObjects.Text;
  private until = 0;

  constructor(scene: Phaser.Scene) {
    this.text = scene.add
      .text(scene.scale.width / 2, 108, "", {
        fontFamily: "Segoe UI, Arial",
        fontSize: "16px",
        color: "#fff6e8",
        backgroundColor: "#23182fcc",
        padding: { x: 12, y: 8 },
        align: "center",
        wordWrap: { width: 640 },
      })
      .setOrigin(0.5, 0)
      .setScrollFactor(0)
      .setDepth(120)
      .setAlpha(0);
  }

  show(msg: string, now: number, dur = 3.2): void {
    this.text.setText(msg);
    this.text.setAlpha(1);
    this.until = now + dur;
  }

  update(now: number): void {
    if (now > this.until) this.text.setAlpha(0);
  }

  destroy(): void {
    this.text.destroy();
  }
}
