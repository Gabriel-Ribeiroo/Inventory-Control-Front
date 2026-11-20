import { DatePipe } from '@angular/common';
import { ChangeDetectionStrategy, Component } from '@angular/core';
import { RouterLink } from '@angular/router';
import { Icon } from '../../../../shared/icon/icon';

@Component({
  selector: 'app-heading',
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [DatePipe, RouterLink, Icon],
  templateUrl: './heading.html',
  host: { class: 'flex flex-wrap items-end justify-between gap-4' },
})
export class Heading {
  protected readonly today = new Date();
}
