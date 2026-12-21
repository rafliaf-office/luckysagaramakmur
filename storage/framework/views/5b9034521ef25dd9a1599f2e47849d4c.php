<?php $__env->startSection('title', 'Ganti Kata Sandi — PBM LSM'); ?>
<?php $__env->startSection('page_title', 'Ganti Kata Sandi'); ?>

<?php $__env->startSection('content'); ?>
<div class="row justify-content-center">
    <div class="col-lg-6">
        <div class="card border-0 shadow-sm">
            <div class="card-header bg-transparent border-bottom py-3">
                <h2 class="h5 fw-semibold mb-1">Perbarui Kata Sandi</h2>
                <p class="text-body-secondary small mb-0">Ganti kata sandi akun aktif Anda.</p>
            </div>
            <div class="card-body p-4" x-data="{ showCurrent: false, showNew: false }">
                <form action="<?php echo e(route('profile.password.update')); ?>" method="POST">
                    <?php echo csrf_field(); ?>
                    <?php echo method_field('PUT'); ?>
                    <div class="mb-3">
                        <label for="current_password" class="form-label fw-medium">Kata Sandi Saat Ini</label>
                        <div class="input-group">
                            <input
                                id="current_password"
                                name="current_password"
                                :type="showCurrent ? 'text' : 'password'"
                                autocomplete="current-password"
                                required
                                class="form-control pbm-input"
                            >
                            <button type="button" class="btn btn-outline-secondary" :aria-pressed="showCurrent.toString()" @click="showCurrent = !showCurrent">
                                <i class="bi" :class="showCurrent ? 'bi-eye-slash' : 'bi-eye'" aria-hidden="true"></i>
                            </button>
                        </div>
                    </div>

                    <div class="mb-3">
                        <label for="password" class="form-label fw-medium">Kata Sandi Baru</label>
                        <div id="pw-hint" class="form-text mt-0 mb-2">Minimal 8 karakter.</div>
                        <div class="input-group">
                            <input
                                id="password"
                                name="password"
                                :type="showNew ? 'text' : 'password'"
                                autocomplete="new-password"
                                minlength="8"
                                required
                                aria-describedby="pw-hint"
                                class="form-control pbm-input"
                            >
                            <button type="button" class="btn btn-outline-secondary" :aria-pressed="showNew.toString()" @click="showNew = !showNew">
                                <i class="bi" :class="showNew ? 'bi-eye-slash' : 'bi-eye'" aria-hidden="true"></i>
                            </button>
                        </div>
                    </div>

                    <div class="mb-4">
                        <label for="password_confirmation" class="form-label fw-medium">Konfirmasi Kata Sandi Baru</label>
                        <input
                            id="password_confirmation"
                            name="password_confirmation"
                            :type="showNew ? 'text' : 'password'"
                            autocomplete="new-password"
                            minlength="8"
                            required
                            class="form-control pbm-input"
                        >
                    </div>

                    <button type="submit" class="btn btn-primary fw-semibold">Simpan Kata Sandi Baru</button>
                </form>
            </div>
        </div>
    </div>
</div>
<?php $__env->stopSection(); ?>

<?php echo $__env->make('pbm.layouts.app', array_diff_key(get_defined_vars(), ['__data' => 1, '__path' => 1]))->render(); ?><?php /**PATH C:\laragon\www\pbm\resources\views/pbm/auth/password.blade.php ENDPATH**/ ?>