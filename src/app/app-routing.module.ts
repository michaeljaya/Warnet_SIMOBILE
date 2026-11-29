import { NgModule } from '@angular/core';
import { PreloadAllModules, RouterModule, Routes } from '@angular/router';

const routes: Routes = [
  {
    path: '',
    redirectTo: 'dashboard',
    pathMatch: 'full'
  },
  {
    path: 'dashboard',
    loadChildren: () => import('./dashboard/dashboard.module').then(m => m.DashboardPageModule)
  },
  {
    path: 'produk',
    loadChildren: () => import('./produk/produk.module').then(m => m.ProdukPageModule)
  },
  // cegah route kosong jika user mengetik /produkdetail tanpa :id
  {
    path: 'produkdetail',
    redirectTo: 'produk',
    pathMatch: 'full'
  },
  {
    path: 'produkdetail/:id',
    loadChildren: () => import('./produkdetail/produkdetail.module').then(m => m.ProdukdetailPageModule)
  },
  {
    path: 'produkform',
    loadChildren: () => import('./produkform/produkform.module').then(m => m.ProdukformPageModule)
  },
  // ganti route produkedit tanpa :id menjadi redirect ke /produk agar tidak membuka form kosong
  {
    path: 'produkedit',
    redirectTo: 'produk',
    pathMatch: 'full'
  },
  {
    path: 'produkedit/:id',
    loadChildren: () => import('./produkedit/produkedit.module').then(m => m.ProdukeditPageModule)
  },
  {
    path: 'transaksi',
    loadChildren: () => import('./transaksi/transaksi.module').then(m => m.TransaksiPageModule)
  },
  {
    path: 'riwayattransaksi',
    loadChildren: () => import('./riwayattransaksi/riwayattransaksi.module').then(m => m.RiwayattransaksiPageModule)
  },
  {
    path: 'profil',
    loadChildren: () => import('./profil/profil.module').then(m => m.ProfilPageModule)
  },
  {
    path: 'pengaturan',
    loadChildren: () => import('./pengaturan/pengaturan.module').then(m => m.PengaturanPageModule)
  },
  {
    path: 'tentang',
    loadChildren: () => import('./tentang/tentang.module').then(m => m.TentangPageModule)
  },
  // route halaman Peta Cabang Leaflet
  {
    path: 'cabang',
    loadChildren: () => import('./cabang/cabang.module').then(m => m.CabangPageModule)
  },
  // route halaman fallback saat aplikasi offline
  {
    path: 'offline',
    loadChildren: () => import('./offline/offline.module').then(m => m.OfflinePageModule)
  },
  {
    path: 'tabs',
    children: [
      { path: 'dashboard', loadChildren: () => import('./dashboard/dashboard.module').then(m => m.DashboardPageModule) },
      { path: 'produk', loadChildren: () => import('./produk/produk.module').then(m => m.ProdukPageModule) },
      { path: 'transaksi', loadChildren: () => import('./transaksi/transaksi.module').then(m => m.TransaksiPageModule) },
      { path: 'riwayattransaksi', loadChildren: () => import('./riwayattransaksi/riwayattransaksi.module').then(m => m.RiwayattransaksiPageModule) },
      { path: 'profil', loadChildren: () => import('./profil/profil.module').then(m => m.ProfilPageModule) },
    ]
  },
  // fallback jika ada path URL yang tidak dikenal
  {
    path: '**',
    redirectTo: 'dashboard'
  }
];

@NgModule({
  imports: [
    RouterModule.forRoot(routes, { preloadingStrategy: PreloadAllModules })
  ],
  exports: [RouterModule]
})
export class AppRoutingModule { }


