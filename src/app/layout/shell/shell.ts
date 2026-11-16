import { ChangeDetectionStrategy, Component, signal } from '@angular/core';
import { RouterLink, RouterLinkActive, RouterOutlet } from '@angular/router';
import { Icon, IconName } from '../../shared/icon/icon';

interface NavItem {
  label: string;
  path: string;
  icon: IconName;
}

@Component({
  selector: 'app-shell',
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [RouterOutlet, RouterLink, RouterLinkActive, Icon],
  templateUrl: './shell.html',
})
export class Shell {
  protected readonly menuOpen = signal(false);

  protected readonly nav: NavItem[] = [
    { label: 'Dashboard', path: '/dashboard', icon: 'grid' },
    { label: 'Produtos', path: '/produtos', icon: 'package' },
    { label: 'Categorias', path: '/categorias', icon: 'tag' },
    { label: 'Movimentações', path: '/movimentacoes', icon: 'swap' },
  ];

  protected closeMenu(): void {
    this.menuOpen.set(false);
  }
}
