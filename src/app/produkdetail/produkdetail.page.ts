import { Component, OnInit, ChangeDetectorRef } from '@angular/core';
import { ActivatedRoute, Router } from '@angular/router';
import { AlertController, LoadingController } from '@ionic/angular/lazy';
import { ProductService, Product } from '../services/product';
import { CartService } from '../services/cart';

@Component({
  selector: 'app-produkdetail',
  templateUrl: './produkdetail.page.html',
  styleUrls: ['./produkdetail.page.scss'],
  standalone: false,
})
export class ProdukdetailPage implements OnInit {
  product: Product | undefined;

  isLoading: boolean = false;
  isOfflineCache: boolean = false;
  errorMessage: string = '';
  requestedId: string = '';

  constructor(
    private route: ActivatedRoute,
    private router: Router,
    private productService: ProductService,
    private cartService: CartService,
    private cdr: ChangeDetectorRef,
    private alertCtrl: AlertController,
    private loadingCtrl: LoadingController
  ) { }

  ngOnInit() {
    //baca parameter :id produk dari URL
    this.route.params.subscribe(params => {
      this.requestedId = params['id'] || '';
      this.muatDetail(this.requestedId);
    });
  }

  ionViewWillEnter() {
    if (this.requestedId) {
      this.muatDetail(this.requestedId);
    }
  }

  //cek validitas :id agar tidak blank page
  async muatDetail(rawId: string) {
    this.isLoading = true;
    this.errorMessage = '';
    this.product = undefined;
    this.cdr.markForCheck();

    const id = Number(rawId);
    if (!rawId || isNaN(id) || id <= 0) {
      this.isLoading = false;
      this.errorMessage = `Parameter ID "${rawId}" tidak valid. Gunakan angka ID produk yang benar.`;
      this.cdr.detectChanges();
      return;
    }

    try {
      const hasil = await this.productService.ambilProdukDetailDenganCache(id);
      this.product = hasil.product;
      this.isOfflineCache = hasil.fromCache;
      if (!this.product) {
        this.errorMessage = hasil.errorMsg || `Produk dengan ID #${id} tidak ditemukan.`;
      } else if (hasil.fromCache) {
        this.errorMessage = hasil.errorMsg;
      }
    } catch (err) {
      this.errorMessage = 'Gagal memuat detail produk.';
    } finally {
      this.isLoading = false;
      this.cdr.detectChanges();
    }
  }

  sisaStok(): number {
    if (!this.product) return 0;
    return this.cartService.ambilSisaStok(this.product);
  }

  tambahKeKeranjang() {
    if (this.product && this.sisaStok() > 0) {
      this.cartService.tambahKeranjang(this.product);
    }
  }

  dapatkanQtyKeranjang(): number {
    if (!this.product) return 0;
    return this.cartService.ambilQtyDiKeranjang(this.product.id);
  }

  kurangiQtyKeranjang() {
    if (!this.product) return;
    this.cartService.kurangiQtyKeranjang(this.product.id);
  }

  get totalCartItems(): number {
    let total = 0;
    const keranjang = this.cartService.ambilKeranjang();
    for (let i = 0; i < keranjang.length; i++) {
      total += keranjang[i].quantity;
    }
    return total;
  }

  //tanya konfirmasi lalu hapus produk di server
  async konfirmasiHapus() {
    if (!this.product) return;
    const target = this.product;

    const alertKonfirmasi = await this.alertCtrl.create({
      header: 'Hapus Produk',
      message: `Yakin ingin menghapus "${target.name}" secara permanen dari server?`,
      buttons: [
        { text: 'Batal', role: 'cancel' },
        {
          text: 'Ya, Hapus',
          role: 'destructive',
          handler: async () => {
            const loading = await this.loadingCtrl.create({ message: 'Menghapus produk...' });
            await loading.present();

            this.productService.hapusProduk(target.id).subscribe({
              next: async (res: any) => {
                await loading.dismiss();
                if (res && res.result === 'success') {
                  this.cartService.hapusDariKeranjang(target.id);
                  const ok = await this.alertCtrl.create({
                    header: 'Berhasil',
                    message: 'Produk berhasil dihapus dari database.',
                    buttons: [{ text: 'OK', handler: () => this.router.navigate(['/produk']) }]
                  });
                  await ok.present();
                } else {
                  const fail = await this.alertCtrl.create({
                    header: 'Gagal',
                    message: res?.message || 'Gagal menghapus produk.',
                    buttons: ['OK']
                  });
                  await fail.present();
                }
              },
              error: async () => {
                await loading.dismiss();
                const errAlert = await this.alertCtrl.create({
                  header: 'Koneksi Gagal',
                  message: 'Tidak dapat menghapus produk saat offline atau server tidak terjangkau.',
                  buttons: ['OK']
                });
                await errAlert.present();
              }
            });
          }
        }
      ]
    });
    await alertKonfirmasi.present();
  }
}