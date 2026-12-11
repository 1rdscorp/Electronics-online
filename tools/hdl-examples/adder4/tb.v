// Exhaustive, self-checking testbench: all 512 inputs
`timescale 1ns/1ps
module adder4_tb;
  reg  [3:0] a, b;
  reg        cin;
  wire [3:0] sum;
  wire       cout;
  integer    c, i, j;
  integer    errors = 0;

  adder4 dut (.a(a), .b(b), .cin(cin),
              .sum(sum), .cout(cout));

  initial begin
    for (c = 0; c < 2; c = c + 1)
      for (i = 0; i < 16; i = i + 1)
        for (j = 0; j < 16; j = j + 1) begin
          a = i; b = j; cin = c;
          #10;
          if ({cout, sum} !== i + j + c) begin
            $display("FAIL: %0d + %0d + %0d gave %0d",
                     i, j, c, {cout, sum});
            errors = errors + 1;
          end
        end
    $display("512 vectors tested, %0d errors", errors);
    $finish;
  end
endmodule
