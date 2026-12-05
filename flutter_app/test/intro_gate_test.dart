import 'package:flutter/material.dart';
import 'package:flutter_test/flutter_test.dart';
import 'package:philatrail/features/welcome/intro_banner.dart';

class _Probe extends StatefulWidget {
  static int created = 0;
  const _Probe();
  @override
  State<_Probe> createState() => _ProbeState();
}

class _ProbeState extends State<_Probe> {
  @override
  void initState() {
    super.initState();
    _Probe.created++;
  }

  @override
  Widget build(BuildContext context) => const SizedBox();
}

void main() {
  testWidgets('child state survives the curtain finishing', (tester) async {
    _Probe.created = 0;
    await tester.pumpWidget(const MaterialApp(home: IntroBanner(child: _Probe())));
    await tester.pump(const Duration(seconds: 10));
    await tester.pump();
    expect(_Probe.created, 1);
  });
}
