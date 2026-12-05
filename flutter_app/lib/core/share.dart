import 'package:share_plus/share_plus.dart';

/// Port of src/lib/share.ts. share_plus always has a native share sheet to
/// fall back to on both platforms, so there's no separate "copy to
/// clipboard" branch here the way the web app needs one for desktop
/// browsers without navigator.share — that branch doesn't apply to a native
/// mobile app and is left out rather than ported pointlessly.
enum ShareOutcome { shared, failed }

/// The sentence shared from the passport page.
String progressShareText(int stamped, int total, String state) {
  if (stamped == 0) return "I'm starting my post office stamp passport for $state.";
  return "I've collected $stamped of $total post office stamps in $state.";
}

Future<ShareOutcome> shareProgress({required String text, required String subject}) async {
  return shareText(text: text, subject: subject);
}

/// General-purpose share, used for anything that isn't the passport-progress
/// sentence above (e.g. a single stamped office). Same AbortError-is-not-an-
/// error reasoning as [shareProgress].
Future<ShareOutcome> shareText({required String text, String? subject}) async {
  try {
    await Share.share(text, subject: subject);
    return ShareOutcome.shared;
  } catch (_) {
    return ShareOutcome.failed;
  }
}

/// Port of officeSlug/officePath in src/lib/seo.ts: the address of an office's public page, e.g. "agumbe-so-577411".
String officeSlug({required String name, String? pincode, required int id}) {
  final base = name
      .toLowerCase()
      .replaceAll(RegExp(r'[^a-z0-9]+'), '-')
      .replaceAll(RegExp(r'^-+|-+$'), '');
  final slug = base.isEmpty ? 'post-office' : base;
  final tail = (pincode == null || pincode.isEmpty) ? '$id' : pincode;
  return '$slug-$tail';
}

/// What gets shared for any office. The same for stamped and unstamped, so it never reveals the sharer's progress.
String officeShareText({required String name, String? pincode, required int id}) =>
    'Check out $name https://philatrail.com/offices/${officeSlug(name: name, pincode: pincode, id: id)}?ref=share';
