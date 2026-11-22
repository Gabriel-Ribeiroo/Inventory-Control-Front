import { ChangeDetectionStrategy, Component, computed, inject, signal } from '@angular/core'
import { RouterLink, RouterLinkActive, RouterOutlet } from '@angular/router'
import { AuthService } from '@/app/core/services/auth/auth.service'
import { Icon, IconName } from '@/app/shared/icon/icon'

interface NavItem {
  label: string
  path: string
  icon: IconName
  adminOnly?: boolean
}

const ROLE_LABELS = { Admin: 'Administrador', Operator: 'Operador' } as const

@Component({
  selector: 'app-shell',
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [RouterOutlet, RouterLink, RouterLinkActive, Icon],
  templateUrl: './shell.html',
})
export class Shell {
  protected readonly auth = inject(AuthService)
  protected readonly menuOpen = signal(false)

  protected readonly user = this.auth.user
  protected readonly roleLabel = computed(() => {
    const role = this.user()?.role
    return role ? ROLE_LABELS[role] : ''
  })
  /** First letters of the first and last names, e.g. "Maria da Silva" -> "MS". */
  protected readonly initials = computed(() => {
    const parts = (this.user()?.name ?? '').trim().split(/\s+/).filter(Boolean)
    if (parts.length === 0) return '?'
    const first = parts[0][0]
    const last = parts.length > 1 ? parts[parts.length - 1][0] : ''
    return (first + last).toUpperCase()
  })

  private readonly allNav: NavItem[] = [
    { label: 'Dashboard', path: '/dashboard', icon: 'grid' },
    { label: 'Produtos', path: '/produtos', icon: 'package' },
    { label: 'Categorias', path: '/categorias', icon: 'tag' },
    { label: 'Movimentações', path: '/movimentacoes', icon: 'swap' },
    { label: 'Cadastrar usuário', path: '/cadastro', icon: 'user-plus', adminOnly: true },
  ]
  protected readonly nav = computed(() => {
    const isAdmin = this.user()?.role === 'Admin'
    return this.allNav.filter((item) => !item.adminOnly || isAdmin)
  })

  protected closeMenu(): void {
    this.menuOpen.set(false)
  }
}
