package io.github.minhthanhweb.coachingpro;

import android.app.Activity;
import android.app.AlertDialog;
import android.os.Bundle;

/** Android bắt app đọc dữ liệu sức khỏe phải có trang nói rõ dùng để làm gì; mở từ màn cấp quyền. */
public class StepsWhy extends Activity {
    @Override protected void onCreate(Bundle b) {
        super.onCreate(b);
        new AlertDialog.Builder(this).setTitle(R.string.st_title).setMessage(R.string.st_why).setPositiveButton(R.string.st_ok, null).setOnDismissListener(d -> finish()).show();
    }
}
