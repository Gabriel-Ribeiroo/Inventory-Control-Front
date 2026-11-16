import { ChangeDetectionStrategy, Component, inject } from '@angular/core';
import { Router } from '@angular/router';
import { Icon } from '../../shared/icon/icon';
import { WarehouseIllustration } from '../../shared/illustrations/warehouse-illustration';

@Component({
  selector: 'app-login',
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [Icon, WarehouseIllustration],
  templateUrl: './login.html',
})
export class Login {
  private readonly router = inject(Router);

  /** No authentication yet: the form only navigates to the dashboard until POST /api/users/login is wired. */
  protected submit(event: Event): void {
    event.preventDefault();
    this.router.navigateByUrl('/dashboard');
  }
}
