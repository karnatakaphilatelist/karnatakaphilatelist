import 'package:flutter_test/flutter_test.dart';
import 'package:philatrail/core/share.dart';

void main() {
  test('office share text is generic and links to the office page', () {
    expect(
      officeShareText(name: 'Agumbe S.O', pincode: '577411', id: 7),
      'Check out Agumbe S.O https://philatrail.com/offices/agumbe-s-o-577411?ref=share',
    );
    expect(officeSlug(name: '***', pincode: '', id: 9), 'post-office-9');
  });
}
