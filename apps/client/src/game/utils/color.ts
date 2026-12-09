import Phaser from 'phaser';

// '#ff8c00' or 'rgb(255, 140, 0)' -> the number Phaser shapes expect (0xff8c00)
export const color = (css: string) => Phaser.Display.Color.ValueToColor(css).color;
