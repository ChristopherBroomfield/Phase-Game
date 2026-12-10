import Phaser from 'phaser';

/** Runs on top of the game scene, unaffected by camera zoom or filters. */
export class UIScene extends Phaser.Scene {
  private label!: Phaser.GameObjects.Text;

  constructor() {
    super('UI');
  }

  create() {
    const style = { fontFamily: 'Georgia, serif', fontSize: '22px', color: '#f4ecd8', stroke: '#1a1410', strokeThickness: 4 };
    this.label = this.add.text(16, 14, '', style);
    this.add.text(16, 44, 'Arrows / WASD to move · hold mouse or touch to walk', { ...style, fontSize: '14px', strokeThickness: 3 }).setAlpha(0.8);

    this.refresh();
    this.registry.events.on('changedata-score', this.refresh, this);
    this.events.once('shutdown', () => this.registry.events.off('changedata-score', this.refresh, this));
  }

  private refresh() {
    const score = this.registry.get('score') as number;
    const total = this.registry.get('total') as number;
    this.label.setText(`Gems: ${score} / ${total}`);

    if (score === total) {
      const { width, height } = this.scale;
      const win = this.add.text(width / 2, height / 2, 'All gems found!', {
        fontFamily: 'Georgia, serif', fontSize: '48px', color: '#ffe48a', stroke: '#1a1410', strokeThickness: 6
      }).setOrigin(0.5).setScale(0);
      this.tweens.add({ targets: win, scale: 1, duration: 500, ease: 'Back.out' });
    }
  }
}
