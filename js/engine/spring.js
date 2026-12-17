/* Пружина: значение плавно догоняет цель. На пружинах держится всё движение */
export class Spring {
	constructor(v, k = 90, d = 19) {
		this.v = this.to = v;
		this.s = 0;
		this.k = k;
		this.d = d;
	}
	step(dt) {
		this.s += (this.k * (this.to - this.v) - this.d * this.s) * dt;
		this.v += this.s * dt;
		if (Math.abs(this.to - this.v) < 0.0006 && Math.abs(this.s) < 0.004) {
			this.v = this.to;
			this.s = 0;
		}
	}
	get busy() {
		return this.v !== this.to || this.s !== 0;
	}
	jump(v) {
		this.v = this.to = v;
		this.s = 0;
	}
}

export const pos = new Spring(0, 70, 17); // что по центру (без границ, рулетка замкнута)
export const open = new Spring(0, 64, 16); // 0: рулетка, 1: карточка открыта
export const ring = new Spring(0, 60, 14.5); // какой вариант спереди
export const size = new Spring(1, 130, 15); // размер зависит от веса

export const inside = () => open.to === 1;
