import 'package:flutter_test/flutter_test.dart';
import 'package:sign_generation/app.dart';

void main() {
  testWidgets('App shell renders title and status bar', (tester) async {
    await tester.pumpWidget(const SignGenerationApp());
    await tester.pumpAndSettle();

    // Title in the top bar
    expect(find.text('Sign Generation'), findsAtLeastNWidgets(1));

    // Status bar version text
    expect(find.textContaining('v1.0.0'), findsOneWidget);
  });
}
