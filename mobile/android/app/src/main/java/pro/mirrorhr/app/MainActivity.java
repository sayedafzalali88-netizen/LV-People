package pro.mirrorhr.app;

import android.os.Bundle;
import com.getcapacitor.BridgeActivity;

public class MainActivity extends BridgeActivity {
    @Override public void onCreate(Bundle savedInstanceState) {
        registerPlugin(MhrTrackPlugin.class);
        super.onCreate(savedInstanceState);
    }
    /** Also runs when a permission box closes: tracking picks up what was just allowed. */
    @Override public void onResume() {
        super.onResume();
        TrackService.startIfNeeded(this);
    }
}
